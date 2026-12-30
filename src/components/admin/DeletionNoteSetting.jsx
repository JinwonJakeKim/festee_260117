import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

// 사용자에게 보여줄 삭제 처리 기간 안내 문구 (운영자가 확인한 값만 입력. 비워두면 "운영자가 확인 후 안내")
export default function DeletionNoteSetting() {
  const queryClient = useQueryClient();
  const [value, setValue] = useState(null);
  const { data: setting } = useQuery({
    queryKey: ["deletionNoteSetting"],
    queryFn: async () => (await base44.entities.SiteSetting.filter({ key: "deletion_processing_note" }))[0] || null,
  });
  const current = value ?? setting?.value ?? "";

  const save = async () => {
    if (setting) await base44.entities.SiteSetting.update(setting.id, { value: current });
    else await base44.entities.SiteSetting.create({ key: "deletion_processing_note", value: current });
    queryClient.invalidateQueries({ queryKey: ["deletionNoteSetting"] });
    setValue(null);
  };

  return (
    <div className="flex gap-2 items-center">
      <Input
        value={current}
        onChange={(e) => setValue(e.target.value)}
        placeholder="처리 기간 안내 문구 (비우면 '운영자가 확인 후 안내')"
        className="bg-gray-900 border-gray-700 text-white text-sm"
      />
      <Button size="sm" onClick={save}>저장</Button>
    </div>
  );
}