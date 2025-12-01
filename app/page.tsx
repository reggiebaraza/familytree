"use client";

import { useEffect, useMemo, useState } from "react";

type PersonId = string;

type Person = {
  id: PersonId;
  name: string;
  birthYear?: string;
  deathYear?: string;
  gender?: "male" | "female" | "other";
  motherId?: PersonId;
  fatherId?: PersonId;
  partnerIds?: PersonId[];
};

type TreeNode = Person & {
  children: TreeNode[];
  depth: number;
  x: number;
  y: number;
};

const STORAGE_KEY = "family-tree-data-v1";

const defaultPeople: Person[] = [
  {
    id: "1",
    name: "You",
    birthYear: "",
    gender: "other"
  }
];

function loadPeople(): Person[] {
  if (typeof window === "undefined") return defaultPeople;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultPeople;
    const parsed = JSON.parse(raw) as Person[];
    if (!Array.isArray(parsed) || parsed.length === 0) return defaultPeople;
    return parsed;
  } catch {
    return defaultPeople;
  }
}

function savePeople(people: Person[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(people));
}

function buildTree(people: Person[]): TreeNode | null {
  if (people.length === 0) return null;
  const byId = new Map<PersonId, TreeNode>();

  for (const person of people) {
    byId.set(person.id, {
      ...person,
      children: [],
      depth: 0,
      x: 0,
      y: 0
    });
  }

  for (const node of byId.values()) {
    if (node.motherId && byId.has(node.motherId)) {
      byId.get(node.motherId)!.children.push(node);
    }
    if (node.fatherId && byId.has(node.fatherId)) {
      byId.get(node.fatherId)!.children.push(node);
    }
  }

  const childIds = new Set<PersonId>();
  for (const node of byId.values()) {
    for (const child of node.children) {
      childIds.add(child.id);
    }
  }

  const roots = [...byId.values()].filter((n) => !childIds.has(n.id));
  const root = roots[0] ?? [...byId.values()][0];

  const levelWidth = 220;
  const levelHeight = 140;
  let maxDepth = 0;

  const assignPositions = (node: TreeNode, depth: number, offsetX: number) => {
    node.depth = depth;
    maxDepth = Math.max(maxDepth, depth);
    if (node.children.length === 0) {
      node.x = offsetX;
      node.y = depth * levelHeight;
      return offsetX + levelWidth;
    }
    let currentX = offsetX;
    const childXs: number[] = [];
    for (const child of node.children) {
      currentX = assignPositions(child, depth + 1, currentX);
      childXs.push(child.x);
    }
    node.x = childXs.reduce((a, b) => a + b, 0) / childXs.length;
    node.y = depth * levelHeight;
    return currentX;
  };

  assignPositions(root, 0, 80);
  return root;
}

function flattenTree(root: TreeNode | null): TreeNode[] {
  if (!root) return [];
  const result: TreeNode[] = [];
  const visit = (node: TreeNode) => {
    result.push(node);
    for (const child of node.children) visit(child);
  };
  visit(root);
  return result;
}

function useFamilyTree() {
  const [people, setPeople] = useState<Person[]>(defaultPeople);

  useEffect(() => {
    setPeople(loadPeople());
  }, []);

  useEffect(() => {
    savePeople(people);
  }, [people]);

  const addPerson = (person: Omit<Person, "id">) => {
    setPeople((prev) => [
      ...prev,
      { ...person, id: (Date.now() + Math.random()).toString(36) }
    ]);
  };

  const updatePerson = (id: PersonId, patch: Partial<Person>) => {
    setPeople((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const removePerson = (id: PersonId) => {
    setPeople((prev) => prev.filter((p) => p.id !== id));
  };

  return { people, addPerson, updatePerson, removePerson };
}

function getNodeLabel(person: Person) {
  const life =
    person.birthYear || person.deathYear
      ? `${person.birthYear ?? "?"} – ${person.deathYear ?? ""}`.trim()
      : "";
  return life ? `${person.name} · ${life}` : person.name;
}

export default function Page() {
  const { people, addPerson, updatePerson, removePerson } = useFamilyTree();
  const [selectedId, setSelectedId] = useState<PersonId | null>(null);

  const treeRoot = useMemo(() => buildTree(people), [people]);
  const nodes = useMemo(() => flattenTree(treeRoot), [treeRoot]);

  const width = 1200;
  const height =
    (nodes.length ? 140 * (Math.max(...nodes.map((n) => n.depth)) + 1) : 400) +
    120;

  const selected = people.find((p) => p.id === selectedId) ?? people[0];

  const handleAddChild = () => {
    if (!selected) return;
    addPerson({
      name: "New person",
      birthYear: "",
      gender: "other",
      motherId: selected.gender === "female" ? selected.id : undefined,
      fatherId: selected.gender === "male" ? selected.id : undefined,
      partnerIds: []
    });
  };

  const handleAddSibling = () => {
    if (!selected) return;
    addPerson({
      name: "New sibling",
      birthYear: "",
      gender: "other",
      motherId: selected.motherId,
      fatherId: selected.fatherId,
      partnerIds: []
    });
  };

  return (
    <div className="flex flex-1 flex-col gap-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/5 px-3 py-1 text-xs font-medium text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Living archive of your family
          </div>
          <h1 className="mt-3 text-balance text-3xl font-semibold tracking-tight text-slate-50 sm:text-4xl">
            Family Tree Visualizer
          </h1>
          <p className="mt-2 max-w-xl text-sm text-slate-300">
            Capture parents, siblings, and generations in a living diagram.
            Your data stays in your browser via local storage.
          </p>
        </div>
        <div className="mt-2 flex gap-3 sm:mt-0">
          <button
            type="button"
            onClick={() =>
              addPerson({
                name: "New family member",
                birthYear: "",
                gender: "other",
                partnerIds: []
              })
            }
            className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-4 py-2 text-sm font-medium text-emerald-950 shadow-lg shadow-emerald-500/30 transition hover:bg-emerald-400"
          >
            <span className="text-base leading-none">＋</span>
            Add person
          </button>
          <button
            type="button"
            onClick={() => {
              if (
                window.confirm(
                  "Reset the tree back to a single person called “You”?"
                )
              ) {
                savePeople(defaultPeople);
                window.location.reload();
              }
            }}
            className="inline-flex items-center gap-2 rounded-full border border-slate-700/80 bg-slate-900/60 px-4 py-2 text-sm font-medium text-slate-200 shadow-sm transition hover:border-slate-500 hover:bg-slate-900/90"
          >
            Reset
          </button>
        </div>
      </header>

      <div className="grid flex-1 gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1.1fr)]">
        <section className="glass-panel relative overflow-hidden">
          <div className="pointer-events-none absolute inset-x-6 top-0 h-40 bg-gradient-to-b from-slate-900 via-slate-900/80 to-transparent" />
          <div className="pointer-events-none absolute inset-x-6 bottom-0 h-40 bg-gradient-to-t from-slate-900 via-slate-900/80 to-transparent" />
          <div className="flex items-center justify-between gap-3 border-b border-slate-800/70 px-6 pb-3 pt-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                Tree overview
              </h2>
              <p className="text-xs text-slate-400">
                Drag to pan · scroll to zoom (browser zoom)
              </p>
            </div>
            <span className="rounded-full bg-slate-800/80 px-3 py-1 text-xs text-slate-300">
              {people.length} people
            </span>
          </div>
          <div className="relative h-[460px] overflow-auto px-2 py-3 scrollbar-thin">
            <svg
              width={width}
              height={height}
              className="mx-auto"
              viewBox={`0 0 ${width} ${height}`}
            >
              <defs>
                <linearGradient
                  id="edgeGradient"
                  x1="0"
                  x2="1"
                  y1="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor="#22c55e" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#22c55e" stopOpacity="0.02" />
                </linearGradient>
                <filter id="glow">
                  <feGaussianBlur stdDeviation="4" result="coloredBlur" />
                  <feMerge>
                    <feMergeNode in="coloredBlur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {nodes.flatMap((node) =>
                node.children.map((child) => {
                  const midY = (node.y + 70 + (child.y - 20)) / 2;
                  return (
                    <path
                      key={`${node.id}-${child.id}`}
                      d={`M${node.x},${node.y + 70} C ${node.x},${midY} ${child.x},${midY} ${child.x},${child.y - 20}`}
                      fill="none"
                      stroke="url(#edgeGradient)"
                      strokeWidth={1.6}
                      className="transition-opacity duration-300 hover:stroke-emerald-400/60"
                    />
                  );
                })
              )}

              {nodes.map((node) => {
                const isSelected = node.id === selected?.id;
                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x - 80},${node.y})`}
                    onClick={() => setSelectedId(node.id)}
                    className="cursor-pointer"
                  >
                    <rect
                      width={160}
                      height={86}
                      rx={18}
                      fill={
                        isSelected
                          ? "rgba(16, 185, 129, 0.2)"
                          : "rgba(15,23,42,0.92)"
                      }
                      stroke={
                        isSelected
                          ? "rgba(45, 212, 191, 0.9)"
                          : "rgba(148, 163, 184, 0.45)"
                      }
                      strokeWidth={isSelected ? 1.7 : 1.1}
                      filter={isSelected ? "url(#glow)" : undefined}
                    />
                    <rect
                      x={10}
                      y={10}
                      width={24}
                      height={24}
                      rx={12}
                      fill={
                        node.gender === "male"
                          ? "rgba(56,189,248,0.3)"
                          : node.gender === "female"
                            ? "rgba(244,114,182,0.35)"
                            : "rgba(52,211,153,0.35)"
                      }
                    />
                    <text
                      x={22}
                      y={26}
                      textAnchor="middle"
                      fontSize={13}
                      fill="#e2e8f0"
                    >
                      {node.name.charAt(0).toUpperCase()}
                    </text>
                    <text
                      x={44}
                      y={26}
                      fontSize={13}
                      fill="#e5e7eb"
                      fontWeight={600}
                    >
                      {node.name}
                    </text>
                    {node.birthYear || node.deathYear ? (
                      <text
                        x={44}
                        y={42}
                        fontSize={11}
                        fill="#9ca3af"
                      >{`${node.birthYear ?? "?"} – ${node.deathYear ?? ""}`}</text>
                    ) : null}
                    {node.motherId || node.fatherId ? (
                      <text
                        x={16}
                        y={64}
                        fontSize={10}
                        fill="#6b7280"
                      >
                        {[
                          node.motherId && "Has mother",
                          node.fatherId && "Has father"
                        ]
                          .filter(Boolean)
                          .join(" • ")}
                      </text>
                    ) : (
                      <text
                        x={16}
                        y={64}
                        fontSize={10}
                        fill="#6b7280"
                      >
                        Root
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </section>

        <section className="glass-panel flex flex-col border border-emerald-500/10">
          <div className="flex items-center justify-between border-b border-slate-800/70 px-5 py-3">
            <h2 className="text-sm font-semibold text-slate-100">
              Person details
            </h2>
            {selected && (
              <button
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      `Remove ${selected.name} from the tree? This will not remove their children.`
                    )
                  ) {
                    removePerson(selected.id);
                    setSelectedId(null);
                  }
                }}
                className="rounded-full border border-red-500/30 bg-red-500/5 px-3 py-1 text-xs font-medium text-red-300 transition hover:bg-red-500/15"
              >
                Remove
              </button>
            )}
          </div>

          <div className="flex flex-1 flex-col gap-4 overflow-hidden px-5 py-4">
            {selected ? (
              <>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500/20 text-base font-semibold text-emerald-300">
                      {selected.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="text-xs font-medium uppercase tracking-wide text-emerald-300">
                        Selected person
                      </div>
                      <div className="text-sm font-semibold text-slate-100">
                        {getNodeLabel(selected)}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs text-slate-300">
                  <button
                    type="button"
                    onClick={handleAddChild}
                    className="flex items-center justify-between rounded-xl border border-slate-700/80 bg-slate-900/80 px-3 py-2 transition hover:border-emerald-400/60 hover:bg-emerald-500/5"
                  >
                    <span>Add child</span>
                    <span className="text-base text-emerald-400">↳</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleAddSibling}
                    className="flex items-center justify-between rounded-xl border border-slate-700/80 bg-slate-900/80 px-3 py-2 transition hover:border-sky-400/60 hover:bg-sky-500/5"
                  >
                    <span>Add sibling</span>
                    <span className="text-base text-sky-400">⤹</span>
                  </button>
                </div>

                <div className="mt-1 flex flex-1 flex-col gap-3 overflow-y-auto pr-1 text-xs text-slate-200 scrollbar-thin">
                  <div className="grid grid-cols-1 gap-3">
                    <label className="space-y-1">
                      <span className="text-[11px] font-medium text-slate-300">
                        Name
                      </span>
                      <input
                        className="w-full rounded-xl border border-slate-700/80 bg-slate-900/70 px-3 py-2 text-xs text-slate-100 shadow-inner shadow-black/40 outline-none ring-1 ring-transparent transition focus:border-emerald-400/70 focus:ring-emerald-500/40"
                        value={selected.name}
                        onChange={(e) =>
                          updatePerson(selected.id, { name: e.target.value })
                        }
                        placeholder="Full name"
                      />
                    </label>

                    <div className="grid grid-cols-2 gap-3">
                      <label className="space-y-1">
                        <span className="text-[11px] font-medium text-slate-300">
                          Birth year
                        </span>
                        <input
                          className="w-full rounded-xl border border-slate-700/80 bg-slate-900/70 px-3 py-2 text-xs text-slate-100 shadow-inner shadow-black/40 outline-none ring-1 ring-transparent transition focus:border-emerald-400/70 focus:ring-emerald-500/40"
                          value={selected.birthYear ?? ""}
                          onChange={(e) =>
                            updatePerson(selected.id, {
                              birthYear: e.target.value
                            })
                          }
                          placeholder="e.g. 1988"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] font-medium text-slate-300">
                          Death year (optional)
                        </span>
                        <input
                          className="w-full rounded-xl border border-slate-700/80 bg-slate-900/70 px-3 py-2 text-xs text-slate-100 shadow-inner shadow-black/40 outline-none ring-1 ring-transparent transition focus:border-emerald-400/70 focus:ring-emerald-500/40"
                          value={selected.deathYear ?? ""}
                          onChange={(e) =>
                            updatePerson(selected.id, {
                              deathYear: e.target.value
                            })
                          }
                          placeholder="e.g. 2060"
                        />
                      </label>
                    </div>

                    <label className="space-y-1">
                      <span className="text-[11px] font-medium text-slate-300">
                        Gender (for colours only)
                      </span>
                      <div className="flex gap-2">
                        {[
                          ["male", "Male"],
                          ["female", "Female"],
                          ["other", "Other / prefer not to say"]
                        ].map(([value, label]) => {
                          const active = selected.gender === value;
                          return (
                            <button
                              key={value}
                              type="button"
                              onClick={() =>
                                updatePerson(selected.id, {
                                  gender: value as Person["gender"]
                                })
                              }
                              className={`flex-1 rounded-full border px-3 py-1.5 text-[11px] font-medium transition ${
                                active
                                  ? "border-emerald-400/80 bg-emerald-500/15 text-emerald-200"
                                  : "border-slate-700/70 bg-slate-900/70 text-slate-300 hover:border-slate-500"
                              }`}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    </label>
                  </div>

                  <div className="mt-2 rounded-2xl border border-slate-800/80 bg-slate-950/70 p-3 text-[11px] text-slate-300">
                    <div className="mb-1 flex items-center justify-between">
                      <span className="font-semibold text-slate-100">
                        Quick tips
                      </span>
                    </div>
                    <ul className="space-y-1.5 list-disc pl-4">
                      <li>
                        Use <span className="font-semibold">Add child</span> to
                        build generations downward from parents.
                      </li>
                      <li>
                        Use <span className="font-semibold">Add sibling</span>{" "}
                        on one person, then connect shared parents to reflect
                        full families.
                      </li>
                      <li>
                        Everything is stored locally in your browser, so you can
                        experiment safely.
                      </li>
                    </ul>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center text-xs text-slate-400">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900/80 text-lg">
                  🌿
                </div>
                <div className="max-w-xs">
                  <p className="font-medium text-slate-200">
                    No one selected yet
                  </p>
                  <p className="mt-1">
                    Click any card in the tree to edit their details, or add a
                    new person from the header.
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}


