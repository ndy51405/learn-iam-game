"use client";

import { useState } from "react";
import type { Level } from "@/data/levels";
import { getResource } from "@/data/world";
import type { Binding, PolicyState, Resource, ResourceType } from "@/lib/iam/types";
import { CupLabel } from "./cup-label";
import { LabelComposer } from "./label-composer";

const TYPE_NAMES: Record<ResourceType, string> = {
  org: "組織",
  folder: "資料夾",
  project: "專案",
  bucket: "Bucket",
  run: "Cloud Run",
  secret: "Secret",
  dataset: "BigQuery",
  sa: "Service account",
  repo: "Artifact Registry",
};

interface Props {
  level: Level;
  state: PolicyState;
  onAdd: (binding: Omit<Binding, "id">) => void;
  onRemove: (id: string) => void;
}

export function ResourceTree({ level, state, onAdd, onRemove }: Props) {
  const [composing, setComposing] = useState<string>();
  const resources = level.resources.map(getResource);

  function renderNode(resource: Resource) {
    const children = resources.filter((r) => r.parent === resource.id);
    const labels = state.bindings.filter((b) => b.resource === resource.id);
    const editable = !resource.external && !resource.planned;
    return (
      <li key={resource.id} className="min-w-0">
        <div
          data-resource={resource.id}
          className={`rounded-md border px-3 py-2 ${
            editable ? "border-line bg-panel" : "border-dashed border-ink-soft/50"
          }`}
        >
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <div className="min-w-0 flex-1">
              <span className="text-xs text-ink-soft">
                {TYPE_NAMES[resource.type]}
                {resource.note && resource.type !== "org" && `，${resource.note}`}
              </span>
              <p className="font-mono text-sm font-bold wrap-anywhere">{resource.name}</p>
            </div>
            {editable && composing !== resource.id && (
              <button
                type="button"
                className="btn-quiet min-h-9 px-3"
                aria-label={`在 ${resource.name} 貼標籤`}
                onClick={() => setComposing(resource.id)}
              >
                貼標籤
              </button>
            )}
            {resource.external && <span className="text-xs text-roselle">別人的資源，無法編輯</span>}
          </div>
          {labels.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {labels.map((binding) => (
                <CupLabel key={binding.id} binding={binding} onRemove={() => onRemove(binding.id)} />
              ))}
            </div>
          )}
          {composing === resource.id && (
            <LabelComposer
              level={level}
              state={state}
              resource={resource}
              onCancel={() => setComposing(undefined)}
              onAdd={(binding) => {
                onAdd(binding);
                setComposing(undefined);
              }}
            />
          )}
        </div>
        {children.length > 0 && (
          <ul className="mt-2 ml-2 space-y-2 border-l-2 border-line pl-3 sm:ml-4 sm:pl-4">
            {children.map(renderNode)}
          </ul>
        )}
      </li>
    );
  }

  return <ul className="space-y-4">{resources.filter((r) => !r.parent).map(renderNode)}</ul>;
}
