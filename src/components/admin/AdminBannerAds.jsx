import { CheckSquare, Edit, Image as ImageIcon, Plus, Square, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export default function AdminBannerAds({ advertisements, selectedAds, onAdd, onEdit, onSelect, onSelectAll, onDelete, onDeleteSelected }) {
  const allSelected = selectedAds.size === advertisements.length;
  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <span className="bg-purple-500 text-white text-xs font-bold px-2 py-0.5 rounded">상업광고</span>
        <h2 className="text-white font-bold text-base">광고 관리</h2>
      </div>
      <Button onClick={onAdd} className="w-full mb-4 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"><Plus className="w-5 h-5 mr-2" />새 광고 추가</Button>
      {advertisements.length > 0 && (
        <Card className="bg-gray-900 border-gray-800 p-4 mb-4">
          <div className="flex items-center justify-between">
            <button onClick={onSelectAll} className="flex items-center gap-2 text-white hover:text-cyan-400 transition-colors">
              {allSelected ? <CheckSquare className="w-5 h-5 text-cyan-400" /> : <Square className="w-5 h-5" />}
              <span className="font-medium">{allSelected ? '전체 해제' : '전체 선택'}</span>
            </button>
            {selectedAds.size > 0 && <div className="flex items-center gap-3"><span className="text-cyan-400 text-sm">{selectedAds.size}개 선택됨</span><Button onClick={onDeleteSelected} className="bg-red-500 hover:bg-red-600 text-white" size="sm"><Trash2 className="w-4 h-4 mr-1" />선택 삭제</Button></div>}
          </div>
        </Card>
      )}
      <div className="space-y-3">
        {advertisements.map(ad => {
          const selected = selectedAds.has(ad.id);
          return (
            <Card key={ad.id} className={`border p-4 transition-all ${selected ? 'bg-purple-900/20 border-purple-400' : 'bg-gray-900 border-gray-800'}`}>
              <div className="flex items-center gap-3">
                <button onClick={() => onSelect(ad.id)} className="flex-shrink-0">{selected ? <CheckSquare className="w-6 h-6 text-purple-400" /> : <Square className="w-6 h-6 text-gray-600 hover:text-gray-400" />}</button>
                <img src={ad.image_url} alt={ad.name} className="w-20 h-20 rounded-lg object-cover" />
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1"><span className="bg-purple-500 text-white text-xs font-bold px-1.5 py-0.5 rounded">상업광고</span><h3 className="text-white font-bold">{ad.name}</h3></div>
                  <p className="text-gray-400 text-sm mb-1">{ad.type}</p>
                  <Badge variant="outline" className={ad.is_active ? 'text-green-400 border-green-400' : 'text-gray-400 border-gray-700'}>{ad.is_active ? '활성' : '비활성'}</Badge>
                </div>
                <div className="flex flex-col gap-2">
                  <Button variant="outline" size="sm" onClick={() => onEdit(ad.id)} className="border-gray-700 text-cyan-400"><Edit className="w-4 h-4" /></Button>
                  <Button variant="outline" size="sm" onClick={() => onDelete(ad.id)} className="border-gray-700 text-red-400"><Trash2 className="w-4 h-4" /></Button>
                </div>
              </div>
            </Card>
          );
        })}
        {advertisements.length === 0 && <Card className="bg-gray-900 border-gray-800 p-12 text-center"><ImageIcon className="w-16 h-16 text-gray-600 mx-auto mb-4" /><p className="text-gray-500">광고가 없습니다</p></Card>}
      </div>
    </div>
  );
}