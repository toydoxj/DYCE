"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { FilterOptions } from "@/types";
import { X } from "lucide-react";

// 필터별 표시 여부 — 값이 채워진 실적이 너무 적은 필터는 페이지가 숨긴다
export interface VisibleFilters {
  usage: boolean;
  structureType: boolean;
  status: boolean;
}

interface ProjectFilterProps {
  filterOptions: FilterOptions;
  visibleFilters: VisibleFilters;
  usage: string;
  structureType: string;
  status: string;
  setFilter: (key: string, value: string) => void;
  clearFilters: () => void;
}

export function ProjectFilter({ filterOptions, visibleFilters, usage, structureType, status, setFilter, clearFilters }: ProjectFilterProps) {
  const hasFilters = usage || structureType || status;
  const anyVisible = visibleFilters.usage || visibleFilters.structureType || visibleFilters.status;
  if (!anyVisible && !hasFilters) return null;

  return (
    <div className="flex flex-wrap items-end gap-4">
      {visibleFilters.usage && (
      <div className="min-w-[180px]">
        <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
          용도
        </label>
        <Select value={usage} onValueChange={(v) => setFilter("usage", v ?? "")}>
          <SelectTrigger>
            <SelectValue placeholder="전체" />
          </SelectTrigger>
          <SelectContent>
            {filterOptions.usages.map((u) => (
              <SelectItem key={u} value={u}>
                {u}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      )}

      {visibleFilters.structureType && (
      <div className="min-w-[180px]">
        <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
          구조형식
        </label>
        <Select
          value={structureType}
          onValueChange={(v) => setFilter("structureType", v ?? "")}
        >
          <SelectTrigger>
            <SelectValue placeholder="전체" />
          </SelectTrigger>
          <SelectContent>
            {filterOptions.structureTypes.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      )}

      {visibleFilters.status && (
      <div className="min-w-[160px]">
        <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
          진행단계
        </label>
        <Select value={status} onValueChange={(v) => setFilter("status", v ?? "")}>
          <SelectTrigger>
            <SelectValue placeholder="전체" />
          </SelectTrigger>
          <SelectContent>
            {filterOptions.statuses.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      )}

      {hasFilters && (
        <Button
          variant="ghost"
          size="sm"
          onClick={clearFilters}
          className="text-muted-foreground"
        >
          <X className="mr-1 h-4 w-4" />
          초기화
        </Button>
      )}
    </div>
  );
}
