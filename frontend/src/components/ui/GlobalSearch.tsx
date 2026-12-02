import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  searchRecords,
  type SearchMatch,
  type SearchResults,
} from "../../api/client";

type SearchGroupKey = "organizations" | "contacts" | "deals";

interface FlatItem {
  kind: SearchGroupKey;
  item: SearchMatch;
}

const GROUPS: { key: SearchGroupKey; label: string }[] = [
  { key: "organizations", label: "Organizations" },
  { key: "contacts", label: "Contacts" },
  { key: "deals", label: "Deals" },
];

export function GlobalSearch() {
  const navigate = useNavigate();
  const listId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResults | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const flatItems: FlatItem[] = results
    ? GROUPS.flatMap((group) =>
        results[group.key].map((item) => ({ kind: group.key, item })),
      )
    : [];

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const data = await searchRecords(trimmed);
        if (!cancelled) {
          setResults(data);
          setIsOpen(true);
          setActiveIndex(-1);
        }
      } catch {
        if (!cancelled) {
          setResults({ organizations: [], contacts: [], deals: [] });
          setIsOpen(true);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }, 150);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  function openMatch(kind: SearchGroupKey, id: string) {
    setIsOpen(false);
    setQuery("");
    setResults(null);
    navigate(`/${kind}/${id}`);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!isOpen) return;
    if (event.key === "Escape") {
      setIsOpen(false);
      return;
    }
    if (!flatItems.length) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => (index + 1) % flatItems.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) =>
        index <= 0 ? flatItems.length - 1 : index - 1,
      );
    } else if (event.key === "Enter" && activeIndex >= 0) {
      event.preventDefault();
      const selected = flatItems[activeIndex];
      openMatch(selected.kind, selected.item.id);
    }
  }

  let runningIndex = -1;

  return (
    <div className="global-search" ref={containerRef}>
      <label className="global-search-field">
        <span className="sr-only">
          Search organizations, contacts, and deals
        </span>
        <input
          type="search"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls={listId}
          aria-autocomplete="list"
          placeholder="Search records..."
          value={query}
          onFocus={() => {
            if (results && query.trim()) setIsOpen(true);
          }}
          onChange={(event) => {
            const nextValue = event.target.value;
            setQuery(nextValue);
            if (!nextValue.trim()) {
              setResults(null);
              setIsOpen(false);
              setIsLoading(false);
              setActiveIndex(-1);
            } else {
              setIsLoading(true);
            }
          }}
          onKeyDown={handleKeyDown}
        />
      </label>
      {isOpen && (
        <div
          id={listId}
          className="global-search-dropdown"
          role="listbox"
          aria-label="Search results"
        >
          {isLoading && <div className="global-search-empty">Searching...</div>}
          {!isLoading && flatItems.length === 0 && (
            <div className="global-search-empty">No matching records</div>
          )}
          {!isLoading &&
            results &&
            GROUPS.map((group) => {
              const items = results[group.key];
              if (!items.length) return null;
              return (
                <div className="global-search-group" key={group.key}>
                  <div className="global-search-group-label">{group.label}</div>
                  {items.map((item) => {
                    runningIndex += 1;
                    const isSelected = runningIndex === activeIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        className={`global-search-option ${isSelected ? "active" : ""}`}
                        onClick={() => openMatch(group.key, item.id)}
                      >
                        <span className="global-search-name">{item.name}</span>
                        {item.subtitle && (
                          <span className="global-search-subtitle">
                            {item.subtitle}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
}
