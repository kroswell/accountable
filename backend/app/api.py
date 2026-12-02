from datetime import date
from decimal import Decimal
from functools import partial
from typing import Annotated, TypedDict
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import delete, func, or_, select, update
from sqlalchemy.engine import Engine

from . import clock
from .auth import AuthenticatedUser, require_current_user
from .db import (
    activities,
    activity_contacts,
    activity_deals,
    contacts,
    deals,
    organizations,
    stage_changes,
)
from .rules import (
    OPEN_STAGES,
    STAGE_PROBABILITIES,
    expected_revenue,
    is_late,
    probability_for,
)
from .schemas import (
    ActivityCreate,
    ContactCreate,
    DealCreate,
    OrganizationCreate,
    StageMove,
)


class PipelineCard(TypedDict):
    value_usd: float
    probability: int


class PipelineColumn(TypedDict):
    stage: str
    cards: list[PipelineCard]
    count: int
    value_usd: float
    expected_revenue: float


def _id(prefix: str) -> str:
    return f"{prefix}-{uuid4().hex[:12]}"


def _date(value):
    return value.isoformat() if value else None


def _dt(value):
    return value.isoformat() if value else None


def _row(row):
    return dict(row)


def org_payload(connection, row):
    item = _row(row)
    item["contact_count"] = connection.scalar(
        select(func.count())
        .select_from(contacts)
        .where(contacts.c.organization_id == item["id"])
    )
    item["deal_count"] = connection.scalar(
        select(func.count())
        .select_from(deals)
        .where(deals.c.organization_id == item["id"])
    )
    return item


def contact_payload(connection, row):
    item = _row(row)
    item["organization_name"] = (
        connection.scalar(
            select(organizations.c.name).where(
                organizations.c.id == item["organization_id"]
            )
        )
        if item["organization_id"]
        else None
    )
    item["created_at"] = _dt(item["created_at"])
    item["updated_at"] = _dt(item["updated_at"])
    return item


def deal_payload(connection, row):
    item = _row(row)
    item["value_usd"] = float(item["value_usd"])
    item["expected_close_date"] = _date(item["expected_close_date"])
    item["actual_close_date"] = _date(item["actual_close_date"])
    item["created_at"] = _dt(item["created_at"])
    item["updated_at"] = _dt(item["updated_at"])
    item["organization_name"] = connection.scalar(
        select(organizations.c.name).where(
            organizations.c.id == item["organization_id"]
        )
    )
    item["main_contact_name"] = (
        connection.scalar(
            select(contacts.c.name).where(contacts.c.id == item["main_contact_id"])
        )
        if item["main_contact_id"]
        else None
    )
    item["late"] = is_late(
        item["stage"],
        date.fromisoformat(item["expected_close_date"])
        if item["expected_close_date"]
        else None,
        clock.today(),
    )
    return item


def activity_payload(connection, row):
    item = _row(row)
    item["happened_at"] = _dt(item["happened_at"])
    item["follow_up_date"] = _date(item["follow_up_date"])
    item["contact_ids"] = list(
        connection.scalars(
            select(activity_contacts.c.contact_id).where(
                activity_contacts.c.activity_id == item["id"]
            )
        )
    )
    item["deal_ids"] = list(
        connection.scalars(
            select(activity_deals.c.deal_id).where(
                activity_deals.c.activity_id == item["id"]
            )
        )
    )
    return item


def timeline(engine: Engine, connection, deal_id=None, contact_id=None):
    rows = []
    if deal_id:
        activity_ids = select(activity_deals.c.activity_id).where(
            activity_deals.c.deal_id == deal_id
        )
        for row in connection.execute(
            select(activities).where(activities.c.id.in_(activity_ids))
        ).mappings():
            rows.append({**activity_payload(connection, row), "kind": "activity"})
        for row in connection.execute(
            select(stage_changes).where(stage_changes.c.deal_id == deal_id)
        ).mappings():
            rows.append(
                {
                    "id": row["id"],
                    "kind": "stage_change",
                    "from_stage": row["from_stage"],
                    "to_stage": row["to_stage"],
                    "happened_at": _dt(row["happened_at"]),
                    "deal_id": deal_id,
                }
            )
    if contact_id:
        activity_ids = select(activity_contacts.c.activity_id).where(
            activity_contacts.c.contact_id == contact_id
        )
        for row in connection.execute(
            select(activities).where(activities.c.id.in_(activity_ids))
        ).mappings():
            rows.append({**activity_payload(connection, row), "kind": "activity"})
    return sorted(rows, key=lambda item: item["happened_at"] or "", reverse=True)


def list_organizations(
    engine: Engine, q: str = "", sort: str = "name", direction: str = "asc"
):
    if sort not in {"name", "industry", "created_at"} or direction not in {
        "asc",
        "desc",
    }:
        raise HTTPException(422, "Unknown sort or direction")
    with engine.connect() as connection:
        query = select(organizations)
        if q:
            term = f"%{q.lower()}%"
            query = query.where(
                or_(
                    func.lower(organizations.c.name).like(term),
                    func.lower(organizations.c.website).like(term),
                    func.lower(organizations.c.industry).like(term),
                )
            )
        column = getattr(organizations.c, sort)
        query = query.order_by(column.asc() if direction == "asc" else column.desc())
        return [
            org_payload(connection, row) for row in connection.execute(query).mappings()
        ]


def create_organization(
    engine: Engine,
    payload: OrganizationCreate,
    current_user: Annotated[AuthenticatedUser, Depends(require_current_user)],
):
    now = clock.now()
    item = {
        "id": _id("org"),
        **payload.model_dump(),
        "added_by": current_user.display_name,
        "updated_by": current_user.display_name,
        "created_at": now,
        "updated_at": now,
    }
    with engine.begin() as connection:
        connection.execute(organizations.insert().values(item))
        return org_payload(
            connection,
            connection.execute(
                select(organizations).where(organizations.c.id == item["id"])
            )
            .mappings()
            .one(),
        )


def get_organization(engine: Engine, record_id: str):
    with engine.connect() as connection:
        row = (
            connection.execute(
                select(organizations).where(organizations.c.id == record_id)
            )
            .mappings()
            .first()
        )
        if not row:
            raise HTTPException(404, "Organization not found")
        item = org_payload(connection, row)
        item["contacts"] = [
            contact_payload(connection, r)
            for r in connection.execute(
                select(contacts).where(contacts.c.organization_id == record_id)
            ).mappings()
        ]
        item["deals"] = [
            deal_payload(connection, r)
            for r in connection.execute(
                select(deals).where(deals.c.organization_id == record_id)
            ).mappings()
        ]
        return item


def update_organization(
    engine: Engine,
    record_id: str,
    payload: OrganizationCreate,
    current_user: Annotated[AuthenticatedUser, Depends(require_current_user)],
):
    with engine.begin() as connection:
        if not connection.scalar(
            select(func.count())
            .select_from(organizations)
            .where(organizations.c.id == record_id)
        ):
            raise HTTPException(404, "Organization not found")
        connection.execute(
            update(organizations)
            .where(organizations.c.id == record_id)
            .values(
                **payload.model_dump(),
                updated_by=current_user.display_name,
                updated_at=clock.now(),
            )
        )
        return org_payload(
            connection,
            connection.execute(
                select(organizations).where(organizations.c.id == record_id)
            )
            .mappings()
            .one(),
        )


def delete_organization(engine: Engine, record_id: str):
    with engine.begin() as connection:
        if not connection.scalar(
            select(func.count())
            .select_from(organizations)
            .where(organizations.c.id == record_id)
        ):
            raise HTTPException(404, "Organization not found")
        linked = {
            "contacts": [
                r.id
                for r in connection.execute(
                    select(contacts.c.id).where(contacts.c.organization_id == record_id)
                )
            ],
            "deals": [
                r.id
                for r in connection.execute(
                    select(deals.c.id).where(deals.c.organization_id == record_id)
                )
            ],
        }
        if linked["contacts"] or linked["deals"]:
            raise HTTPException(409, detail={"linked": linked})
        connection.execute(delete(organizations).where(organizations.c.id == record_id))


def list_contacts(
    engine: Engine,
    q: str = "",
    status: str = "all",
    sort: str = "name",
    direction: str = "asc",
):
    if (
        status not in {"all", "Lead", "Qualified", "Customer"}
        or sort not in {"name", "status", "email"}
        or direction not in {"asc", "desc"}
    ):
        raise HTTPException(422, "Invalid filter")
    with engine.connect() as connection:
        query = select(contacts)
        if status != "all":
            query = query.where(contacts.c.status == status)
        if q:
            term = f"%{q.lower()}%"
            query = query.join(organizations, isouter=True).where(
                or_(
                    func.lower(contacts.c.name).like(term),
                    func.lower(contacts.c.email).like(term),
                    func.lower(contacts.c.phone).like(term),
                    func.lower(organizations.c.name).like(term),
                )
            )
        column = getattr(contacts.c, sort)
        query = query.order_by(column.asc() if direction == "asc" else column.desc())
        return [
            contact_payload(connection, r) for r in connection.execute(query).mappings()
        ]


def create_contact(
    engine: Engine,
    payload: ContactCreate,
    current_user: Annotated[AuthenticatedUser, Depends(require_current_user)],
):
    now = clock.now()
    item = {
        "id": _id("contact"),
        **payload.model_dump(),
        "email": str(payload.email) if payload.email else None,
        "added_by": current_user.display_name,
        "updated_by": current_user.display_name,
        "created_at": now,
        "updated_at": now,
    }
    with engine.begin() as connection:
        if item["organization_id"] and (
            not connection.scalar(
                select(func.count())
                .select_from(organizations)
                .where(organizations.c.id == item["organization_id"])
            )
        ):
            raise HTTPException(422, "Organization not found")
        connection.execute(contacts.insert().values(item))
        return contact_payload(
            connection,
            connection.execute(select(contacts).where(contacts.c.id == item["id"]))
            .mappings()
            .one(),
        )


def get_contact(engine: Engine, record_id: str):
    with engine.connect() as connection:
        row = (
            connection.execute(select(contacts).where(contacts.c.id == record_id))
            .mappings()
            .first()
        )
        if not row:
            raise HTTPException(404, "Contact not found")
        item = contact_payload(connection, row)
        item["deals"] = [
            deal_payload(connection, r)
            for r in connection.execute(
                select(deals).where(deals.c.main_contact_id == record_id)
            ).mappings()
        ]
        item["timeline"] = timeline(engine, connection, contact_id=record_id)
        return item


def update_contact(
    engine: Engine,
    record_id: str,
    payload: ContactCreate,
    current_user: Annotated[AuthenticatedUser, Depends(require_current_user)],
):
    with engine.begin() as connection:
        if not connection.scalar(
            select(func.count()).select_from(contacts).where(contacts.c.id == record_id)
        ):
            raise HTTPException(404, "Contact not found")
        values = payload.model_dump()
        values["email"] = str(payload.email) if payload.email else None
        values["updated_by"] = current_user.display_name
        values["updated_at"] = clock.now()
        connection.execute(
            update(contacts).where(contacts.c.id == record_id).values(**values)
        )
        return contact_payload(
            connection,
            connection.execute(select(contacts).where(contacts.c.id == record_id))
            .mappings()
            .one(),
        )


def delete_contact(engine: Engine, record_id: str):
    with engine.begin() as connection:
        if not connection.scalar(
            select(func.count()).select_from(contacts).where(contacts.c.id == record_id)
        ):
            raise HTTPException(404, "Contact not found")
        connection.execute(
            update(deals)
            .where(deals.c.main_contact_id == record_id)
            .values(main_contact_id=None)
        )
        connection.execute(
            delete(activity_contacts).where(activity_contacts.c.contact_id == record_id)
        )
        connection.execute(delete(contacts).where(contacts.c.id == record_id))


def list_deals(
    engine: Engine,
    q: str = "",
    stage: str = "all",
    sort: str = "name",
    direction: str = "asc",
):
    if (
        stage != "all"
        and stage not in STAGE_PROBABILITIES
        or sort not in {"name", "stage", "value_usd", "expected_close_date"}
        or direction not in {"asc", "desc"}
    ):
        raise HTTPException(422, "Invalid filter")
    with engine.connect() as connection:
        query = select(deals)
        if stage != "all":
            query = query.where(deals.c.stage == stage)
        if q:
            term = f"%{q.lower()}%"
            query = (
                query.join(organizations)
                .join(contacts, deals.c.main_contact_id == contacts.c.id, isouter=True)
                .where(
                    or_(
                        func.lower(deals.c.name).like(term),
                        func.lower(organizations.c.name).like(term),
                        func.lower(contacts.c.name).like(term),
                    )
                )
            )
        column = getattr(deals.c, sort)
        query = query.order_by(column.asc() if direction == "asc" else column.desc())
        return [
            deal_payload(connection, r) for r in connection.execute(query).mappings()
        ]


def create_deal(
    engine: Engine,
    payload: DealCreate,
    current_user: Annotated[AuthenticatedUser, Depends(require_current_user)],
):
    now = clock.now()
    probability, source = probability_for(payload.stage, payload.probability)
    item = {
        "id": _id("deal"),
        **payload.model_dump(exclude={"probability"}),
        "value_usd": Decimal(str(payload.value_usd)),
        "probability": probability,
        "probability_source": source,
        "position": 0,
        "added_by": current_user.display_name,
        "updated_by": current_user.display_name,
        "created_at": now,
        "updated_at": now,
    }
    with engine.begin() as connection:
        if not connection.scalar(
            select(func.count())
            .select_from(organizations)
            .where(organizations.c.id == item["organization_id"])
        ):
            raise HTTPException(422, "Organization not found")
        item["position"] = connection.scalar(
            select(func.count())
            .select_from(deals)
            .where(deals.c.stage == item["stage"])
        )
        connection.execute(deals.insert().values(item))
        return deal_payload(
            connection,
            connection.execute(select(deals).where(deals.c.id == item["id"]))
            .mappings()
            .one(),
        )


def get_deal(engine: Engine, record_id: str):
    with engine.connect() as connection:
        row = (
            connection.execute(select(deals).where(deals.c.id == record_id))
            .mappings()
            .first()
        )
        if not row:
            raise HTTPException(404, "Deal not found")
        item = deal_payload(connection, row)
        item["timeline"] = timeline(engine, connection, deal_id=record_id)
        return item


def update_deal(
    engine: Engine,
    record_id: str,
    payload: DealCreate,
    current_user: Annotated[AuthenticatedUser, Depends(require_current_user)],
):
    with engine.begin() as connection:
        old = (
            connection.execute(select(deals).where(deals.c.id == record_id))
            .mappings()
            .first()
        )
        if not old:
            raise HTTPException(404, "Deal not found")
        values = payload.model_dump(exclude={"probability"})
        values["value_usd"] = Decimal(str(payload.value_usd))
        values["updated_by"] = current_user.display_name
        values["updated_at"] = clock.now()
        stage_changed = old["stage"] != payload.stage
        if payload.probability is not None:
            values.update(probability=payload.probability, probability_source="manual")
        elif stage_changed and old["probability_source"] == "derived":
            values.update(
                probability=STAGE_PROBABILITIES[payload.stage],
                probability_source="derived",
            )
        if stage_changed:
            connection.execute(
                stage_changes.insert().values(
                    id=_id("stage-change"),
                    deal_id=record_id,
                    from_stage=old["stage"],
                    to_stage=payload.stage,
                    happened_at=clock.now(),
                )
            )
        connection.execute(
            update(deals).where(deals.c.id == record_id).values(**values)
        )
        return deal_payload(
            connection,
            connection.execute(select(deals).where(deals.c.id == record_id))
            .mappings()
            .one(),
        )


def delete_deal(engine: Engine, record_id: str):
    with engine.begin() as connection:
        if not connection.scalar(
            select(func.count()).select_from(deals).where(deals.c.id == record_id)
        ):
            raise HTTPException(404, "Deal not found")
        ids = select(activity_deals.c.activity_id).where(
            activity_deals.c.deal_id == record_id
        )
        connection.execute(delete(activities).where(activities.c.id.in_(ids)))
        connection.execute(delete(deals).where(deals.c.id == record_id))


def list_activities(
    engine: Engine, contact_id: str | None = None, deal_id: str | None = None
):
    with engine.connect() as connection:
        query = select(activities).order_by(activities.c.happened_at.desc())
        rows = list(connection.execute(query).mappings())
        return [
            activity_payload(connection, r)
            for r in rows
            if (
                not contact_id
                or contact_id in activity_payload(connection, r)["contact_ids"]
            )
            and (not deal_id or deal_id in activity_payload(connection, r)["deal_ids"])
        ]


def create_activity(
    engine: Engine,
    payload: ActivityCreate,
    current_user: Annotated[AuthenticatedUser, Depends(require_current_user)],
):
    now = clock.now()
    item = {
        "id": _id("activity"),
        **payload.model_dump(exclude={"contact_id", "deal_id"}),
        "added_by": current_user.display_name,
        "updated_by": current_user.display_name,
        "created_at": now,
        "updated_at": now,
    }
    with engine.begin() as connection:
        if payload.contact_id and (
            not connection.scalar(
                select(func.count())
                .select_from(contacts)
                .where(contacts.c.id == payload.contact_id)
            )
        ):
            raise HTTPException(422, "Contact not found")
        if payload.deal_id and (
            not connection.scalar(
                select(func.count())
                .select_from(deals)
                .where(deals.c.id == payload.deal_id)
            )
        ):
            raise HTTPException(422, "Deal not found")
        connection.execute(activities.insert().values(item))
        if payload.contact_id:
            connection.execute(
                activity_contacts.insert().values(
                    activity_id=item["id"], contact_id=payload.contact_id
                )
            )
        if payload.deal_id:
            connection.execute(
                activity_deals.insert().values(
                    activity_id=item["id"], deal_id=payload.deal_id
                )
            )
        return activity_payload(
            connection,
            connection.execute(select(activities).where(activities.c.id == item["id"]))
            .mappings()
            .one(),
        )


def update_activity(
    engine: Engine,
    record_id: str,
    payload: ActivityCreate,
    current_user: Annotated[AuthenticatedUser, Depends(require_current_user)],
):
    with engine.begin() as connection:
        if not connection.scalar(
            select(func.count())
            .select_from(activities)
            .where(activities.c.id == record_id)
        ):
            raise HTTPException(404, "Activity not found")
        if payload.contact_id and (
            not connection.scalar(
                select(func.count())
                .select_from(contacts)
                .where(contacts.c.id == payload.contact_id)
            )
        ):
            raise HTTPException(422, "Contact not found")
        if payload.deal_id and (
            not connection.scalar(
                select(func.count())
                .select_from(deals)
                .where(deals.c.id == payload.deal_id)
            )
        ):
            raise HTTPException(422, "Deal not found")
        connection.execute(
            update(activities)
            .where(activities.c.id == record_id)
            .values(
                **payload.model_dump(exclude={"contact_id", "deal_id"}),
                updated_by=current_user.display_name,
                updated_at=clock.now(),
            )
        )
        connection.execute(
            delete(activity_contacts).where(
                activity_contacts.c.activity_id == record_id
            )
        )
        connection.execute(
            delete(activity_deals).where(activity_deals.c.activity_id == record_id)
        )
        if payload.contact_id:
            connection.execute(
                activity_contacts.insert().values(
                    activity_id=record_id, contact_id=payload.contact_id
                )
            )
        if payload.deal_id:
            connection.execute(
                activity_deals.insert().values(
                    activity_id=record_id, deal_id=payload.deal_id
                )
            )
        return activity_payload(
            connection,
            connection.execute(select(activities).where(activities.c.id == record_id))
            .mappings()
            .one(),
        )


def delete_activity(engine: Engine, record_id: str):
    with engine.begin() as connection:
        if not connection.scalar(
            select(func.count())
            .select_from(activities)
            .where(activities.c.id == record_id)
        ):
            raise HTTPException(404, "Activity not found")
        connection.execute(delete(activities).where(activities.c.id == record_id))


def pipeline(engine: Engine):
    with engine.connect() as connection:
        columns: list[PipelineColumn] = []
        for stage in STAGE_PROBABILITIES:
            cards = [
                deal_payload(connection, r)
                for r in connection.execute(
                    select(deals)
                    .where(deals.c.stage == stage)
                    .order_by(deals.c.position)
                ).mappings()
            ]
            columns.append(
                {
                    "stage": stage,
                    "cards": cards,
                    "count": len(cards),
                    "value_usd": sum((c["value_usd"] for c in cards)),
                    "expected_revenue": sum(
                        (
                            float(expected_revenue(c["value_usd"], c["probability"]))
                            for c in cards
                        )
                    ),
                }
            )
        open_cards = [c for col in columns[:4] for c in col["cards"]]
        return {
            "columns": columns,
            "open_value_usd": sum((c["value_usd"] for c in open_cards)),
            "open_expected_revenue": sum(
                (
                    float(expected_revenue(c["value_usd"], c["probability"]))
                    for c in open_cards
                )
            ),
        }


def move_deal(
    engine: Engine,
    record_id: str,
    payload: StageMove,
    current_user: Annotated[AuthenticatedUser, Depends(require_current_user)],
):
    with engine.begin() as connection:
        old = (
            connection.execute(select(deals).where(deals.c.id == record_id))
            .mappings()
            .first()
        )
        if not old:
            raise HTTPException(404, "Deal not found")
        source_ids = list(
            connection.scalars(
                select(deals.c.id)
                .where(deals.c.stage == old["stage"], deals.c.id != record_id)
                .order_by(deals.c.position, deals.c.name)
            )
        )
        if old["stage"] == payload.stage:
            target_ids = [*source_ids]
            insert_at = min(payload.position, len(target_ids))
        else:
            source_ids = [*source_ids]
            target_ids = list(
                connection.scalars(
                    select(deals.c.id)
                    .where(deals.c.stage == payload.stage)
                    .order_by(deals.c.position, deals.c.name)
                )
            )
            insert_at = min(payload.position, len(target_ids))
        target_ids.insert(insert_at, record_id)
        probability_source = old["probability_source"]
        probability = old["probability"]
        if old["stage"] != payload.stage and probability_source == "derived":
            probability = STAGE_PROBABILITIES[payload.stage]
        connection.execute(
            update(deals)
            .where(deals.c.id == record_id)
            .values(
                stage=payload.stage,
                position=insert_at,
                probability=probability,
                updated_by=current_user.display_name,
                updated_at=clock.now(),
            )
        )
        if old["stage"] != payload.stage:
            connection.execute(
                stage_changes.insert().values(
                    id=_id("stage-change"),
                    deal_id=record_id,
                    from_stage=old["stage"],
                    to_stage=payload.stage,
                    happened_at=clock.now(),
                )
            )
        for index, deal_id in enumerate(target_ids):
            connection.execute(
                update(deals).where(deals.c.id == deal_id).values(position=index)
            )
        if old["stage"] != payload.stage:
            for index, deal_id in enumerate(source_ids):
                connection.execute(
                    update(deals).where(deals.c.id == deal_id).values(position=index)
                )
        return deal_payload(
            connection,
            connection.execute(select(deals).where(deals.c.id == record_id))
            .mappings()
            .one(),
        )


def dashboard(engine: Engine):
    with engine.connect() as connection:
        all_deals = [
            deal_payload(connection, r)
            for r in connection.execute(select(deals)).mappings()
        ]
        open_deals = [d for d in all_deals if d["stage"] in OPEN_STAGES]
        month_start = clock.today().replace(day=1)
        won = [
            d
            for d in all_deals
            if d["stage"] == "Won"
            and d["actual_close_date"]
            and (d["actual_close_date"][:7] == month_start.isoformat()[:7])
        ]
        activity_rows = list(
            connection.execute(
                select(activities).order_by(activities.c.happened_at.desc()).limit(10)
            ).mappings()
        )
        recent_activity = [activity_payload(connection, row) for row in activity_rows]
        stage_rows = connection.execute(
            select(
                stage_changes.c.id,
                stage_changes.c.deal_id,
                deals.c.name.label("deal_name"),
                stage_changes.c.from_stage,
                stage_changes.c.to_stage,
                stage_changes.c.happened_at,
            )
            .join(deals, deals.c.id == stage_changes.c.deal_id)
            .order_by(stage_changes.c.happened_at.desc())
            .limit(10)
        ).mappings()
        recent_activity.extend(
            (
                {
                    "id": row["id"],
                    "kind": "stage_change",
                    "deal_id": row["deal_id"],
                    "deal_name": row["deal_name"],
                    "from_stage": row["from_stage"],
                    "to_stage": row["to_stage"],
                    "happened_at": _dt(row["happened_at"]),
                }
                for row in stage_rows
            )
        )
        recent_activity.sort(
            key=lambda activity: activity["happened_at"] or "", reverse=True
        )
        pending = [
            activity_payload(connection, r)
            for r in connection.execute(
                select(activities)
                .where(activities.c.follow_up_date.is_not(None), ~activities.c.done)
                .order_by(activities.c.follow_up_date)
            ).mappings()
        ]
        return {
            "open_pipeline": sum((d["value_usd"] for d in open_deals)),
            "open_expected_revenue": sum(
                (
                    float(expected_revenue(d["value_usd"], d["probability"]))
                    for d in open_deals
                )
            ),
            "won_this_month": sum((d["value_usd"] for d in won)),
            "deals_won": len(won),
            "late_deals": sum(
                (
                    is_late(
                        d["stage"],
                        date.fromisoformat(d["expected_close_date"])
                        if d["expected_close_date"]
                        else None,
                        clock.today(),
                    )
                    for d in open_deals
                )
            ),
            "pending_follow_ups": pending,
            "recent_activity": recent_activity[:10],
        }


def search_records(engine: Engine, q: str = ""):
    term = q.strip()
    if not term:
        return {"organizations": [], "contacts": [], "deals": []}
    pattern = f"%{term}%"
    with engine.connect() as connection:
        org_rows = connection.execute(
            select(organizations.c.id, organizations.c.name, organizations.c.industry)
            .where(organizations.c.name.ilike(pattern))
            .order_by(organizations.c.name.asc())
            .limit(8)
        ).mappings()
        contact_rows = connection.execute(
            select(
                contacts.c.id,
                contacts.c.name,
                contacts.c.email,
                organizations.c.name.label("organization_name"),
            )
            .join(
                organizations,
                contacts.c.organization_id == organizations.c.id,
                isouter=True,
            )
            .where(contacts.c.name.ilike(pattern))
            .order_by(contacts.c.name.asc())
            .limit(8)
        ).mappings()
        deal_rows = connection.execute(
            select(
                deals.c.id,
                deals.c.name,
                deals.c.stage,
                organizations.c.name.label("organization_name"),
            )
            .join(organizations, deals.c.organization_id == organizations.c.id)
            .where(deals.c.name.ilike(pattern))
            .order_by(deals.c.name.asc())
            .limit(8)
        ).mappings()
        return {
            "organizations": [
                {"id": r["id"], "name": r["name"], "subtitle": r["industry"]}
                for r in org_rows
            ],
            "contacts": [
                {
                    "id": r["id"],
                    "name": r["name"],
                    "subtitle": r["organization_name"] or r["email"],
                }
                for r in contact_rows
            ],
            "deals": [
                {
                    "id": r["id"],
                    "name": r["name"],
                    "subtitle": r["organization_name"] or r["stage"],
                }
                for r in deal_rows
            ],
        }


def router_for(engine: Engine) -> APIRouter:
    router = APIRouter(prefix="/api", dependencies=[Depends(require_current_user)])
    router.add_api_route(
        "/organizations", partial(list_organizations, engine), methods=["GET"]
    )
    router.add_api_route(
        "/organizations",
        partial(create_organization, engine),
        methods=["POST"],
        status_code=201,
    )
    router.add_api_route(
        "/organizations/{record_id}", partial(get_organization, engine), methods=["GET"]
    )
    router.add_api_route(
        "/organizations/{record_id}",
        partial(update_organization, engine),
        methods=["PUT"],
    )
    router.add_api_route(
        "/organizations/{record_id}",
        partial(delete_organization, engine),
        methods=["DELETE"],
        status_code=204,
    )
    router.add_api_route("/contacts", partial(list_contacts, engine), methods=["GET"])
    router.add_api_route(
        "/contacts", partial(create_contact, engine), methods=["POST"], status_code=201
    )
    router.add_api_route(
        "/contacts/{record_id}", partial(get_contact, engine), methods=["GET"]
    )
    router.add_api_route(
        "/contacts/{record_id}", partial(update_contact, engine), methods=["PUT"]
    )
    router.add_api_route(
        "/contacts/{record_id}",
        partial(delete_contact, engine),
        methods=["DELETE"],
        status_code=204,
    )
    router.add_api_route("/deals", partial(list_deals, engine), methods=["GET"])
    router.add_api_route(
        "/deals", partial(create_deal, engine), methods=["POST"], status_code=201
    )
    router.add_api_route(
        "/deals/{record_id}", partial(get_deal, engine), methods=["GET"]
    )
    router.add_api_route(
        "/deals/{record_id}", partial(update_deal, engine), methods=["PUT"]
    )
    router.add_api_route(
        "/deals/{record_id}",
        partial(delete_deal, engine),
        methods=["DELETE"],
        status_code=204,
    )
    router.add_api_route(
        "/activities", partial(list_activities, engine), methods=["GET"]
    )
    router.add_api_route(
        "/activities",
        partial(create_activity, engine),
        methods=["POST"],
        status_code=201,
    )
    router.add_api_route(
        "/activities/{record_id}", partial(update_activity, engine), methods=["PUT"]
    )
    router.add_api_route(
        "/activities/{record_id}",
        partial(delete_activity, engine),
        methods=["DELETE"],
        status_code=204,
    )
    router.add_api_route("/pipeline", partial(pipeline, engine), methods=["GET"])
    router.add_api_route(
        "/deals/{record_id}/move", partial(move_deal, engine), methods=["POST"]
    )
    router.add_api_route("/dashboard", partial(dashboard, engine), methods=["GET"])
    router.add_api_route("/search", partial(search_records, engine), methods=["GET"])
    return router
