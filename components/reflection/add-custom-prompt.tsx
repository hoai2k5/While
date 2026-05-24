"use client";

import { useState } from "react";
import type { CustomPromptResponse } from "@/lib/validation/days";

type AddCustomPromptProps = {
  prompts: CustomPromptResponse[];
  onChange: (prompts: CustomPromptResponse[]) => void;
};

export const AddCustomPrompt = ({ prompts, onChange }: AddCustomPromptProps) => {
  const [newLabel, setNewLabel] = useState("");

  const add = () => {
    const label = newLabel.trim();
    if (!label) return;
    onChange([...prompts, { label, content: "" }]);
    setNewLabel("");
  };

  const updateContent = (index: number, content: string) => {
    onChange(prompts.map((p, i) => (i === index ? { ...p, content } : p)));
  };

  const remove = (index: number) => {
    onChange(prompts.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      {prompts.map((prompt, i) => (
        <div key={i} className="glass-card p-5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <span className="font-heading text-lg text-foreground">{prompt.label}</span>
            <button
              type="button"
              onClick={() => remove(i)}
              aria-label={`Xoá câu hỏi "${prompt.label}"`}
              className="flex-shrink-0 text-muted hover:text-foreground transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-accent rounded p-1 min-w-[44px] min-h-[44px] flex items-center justify-center"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <path
                  d="M1 1L13 13M13 1L1 13"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
          <textarea
            value={prompt.content}
            onChange={(e) => updateContent(i, e.target.value)}
            placeholder="Viết câu trả lời..."
            rows={2}
            maxLength={2000}
            className="w-full bg-transparent text-foreground text-sm leading-relaxed placeholder:text-muted resize-none focus:outline-none"
          />
        </div>
      ))}

      <div className="flex gap-2">
        <input
          type="text"
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && add()}
          placeholder="Thêm câu hỏi riêng của bạn..."
          maxLength={200}
          className="flex-1 bg-surface text-foreground text-sm px-4 py-2.5 rounded-lg border border-border placeholder:text-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        />
        <button
          type="button"
          onClick={add}
          disabled={!newLabel.trim()}
          className="px-4 py-2.5 rounded-lg bg-surface text-foreground text-sm border border-border hover:border-accent transition-colors disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 min-h-[44px]"
        >
          Thêm
        </button>
      </div>
    </div>
  );
};
