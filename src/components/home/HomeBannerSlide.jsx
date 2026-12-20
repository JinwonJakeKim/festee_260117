import { Play } from 'lucide-react';

export default function HomeBannerSlide({ banner, isCenter, width, onClick, adClickToWatch }) {
  return (
    <button type="button" className="flex-shrink-0 bg-black text-left" style={{ width, height: 208, padding: '0 8px' }} onClick={onClick}>
      <div className="relative w-full h-full bg-black rounded-2xl overflow-hidden cursor-pointer" style={{ transform: isCenter ? 'scale(1)' : 'scale(0.95)', transition: 'transform 300ms' }}>
        <img src={banner.image} alt={banner.name} className="block w-full h-full object-cover bg-black" />
        {!isCenter && <div className="absolute inset-0 bg-black/50 z-10 pointer-events-none transition-opacity duration-300" />}
        {isCenter && banner.type === 'ad' && banner.videoUrl && (
          <div className="absolute bottom-4 right-4">
            <div className="w-12 h-12 rounded-full bg-white/90 hover:bg-white flex items-center justify-center shadow-lg">
              <Play className="w-6 h-6 text-red-600 ml-0.5" fill="currentColor" />
            </div>
          </div>
        )}
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-4">
          <p className="text-white text-base font-bold mb-1 drop-shadow-lg">{banner.name}</p>
          <p className="text-gray-200 text-xs drop-shadow">
            {banner.type === 'festival' ? banner.date : banner.videoUrl ? adClickToWatch : 'Click to learn more'}
          </p>
        </div>
      </div>
    </button>
  );
}