import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

// 사용자에게 안내할 계정 삭제 처리 목표 기간(일). 비어 있으면 기본 7일.
export default function DeletionNoteSetting() {
  const queryClient = useQueryClient();
  const [value, setValue] = useState(null);
  const { data: setting } = useQuery({
    queryKey: ["deletionTargetDays"],
    queryFn: async () => (await base44.entities.SiteSetting.filter({ key: "deletion_target_days" }))[0] || null,
  });
  const current = value ?? setting?.value ?? "7";

  const save = async () => {
    const n = parseInt(current, 10);
    if (!(n > 0 && n <= 90)) return;
    if (setting) await base44.entities.SiteSetting.update(setting.id, { value: String(n) });
    else await base44.entities.SiteSetting.create({ key: "deletion_target_days", value: String(n) });
    queryClient.invalidateQueries({ queryKey: ["deletionTargetDays"] });
    setValue(null);
  };

  return (
    <div className="flex gap-2 items-center">
      <span className="text-gray-400 text-sm shrink-0">처리 목표 기간(일)</span>
      <Input
        type="number"
        min="1"
        max="90"
        value={current}
        onChange={(e) => setValue(e.target.value)}
        className="bg-gray-900 border-gray-700 text-white text-sm w-24"
      />
      <Button size="sm" onClick={save}>저장</Button>
    </div>
  );
}