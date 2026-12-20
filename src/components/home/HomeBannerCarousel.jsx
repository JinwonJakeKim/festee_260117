import { useEffect, useRef, useState } from 'react';
import HomeBannerSlide from '@/components/home/HomeBannerSlide';

export default function HomeBannerCarousel({ banners, onBannerClick, adClickToWatch }) {
  const track = useRef(null);
  const touchStart = useRef(null);
  const [width, setWidth] = useState(() => Math.min(window.innerWidth, 640));
  const [index, setIndex] = useState(0);
  const [drag, setDrag] = useState(null);
  const [jump, setJump] = useState(false);
  const count = banners.length;
  const slideWidth = width * 0.84;
  const move = (by) => setIndex(i => Math.max(-1, Math.min(count, i + by)));

  useEffect(() => {
    const element = track.current;
    const measure = () => setWidth(element.offsetWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (index >= 0 && index < count) return;
    const timer = setTimeout(() => { setJump(true); setIndex(index < 0 ? count - 1 : 0); }, 300);
    return () => clearTimeout(timer);
  }, [index, count]);

  useEffect(() => {
    if (!jump) return;
    const timer = setTimeout(() => setJump(false), 50);
    return () => clearTimeout(timer);
  }, [jump]);

  useEffect(() => {
    if (count < 2 || drag !== null) return;
    const timer = setInterval(() => setIndex(i => Math.min(count, i + 1)), 5000);
    return () => clearInterval(timer);
  }, [count, drag]);

  const stopTouch = () => { touchStart.current = null; setDrag(null); };
  const finishTouch = (e) => {
    const delta = e.changedTouches[0].clientX - touchStart.current;
    if (touchStart.current !== null && Math.abs(delta) > 40) move(delta < 0 ? 1 : -1);
    stopTouch();
  };

  return (
    <div className="max-w-screen-sm mx-auto py-4 bg-black">
      <div ref={track} className="relative overflow-hidden h-52 bg-black" onTouchStart={e => { touchStart.current = e.touches[0].clientX; setDrag(0); }} onTouchMove={e => setDrag(e.touches[0].clientX - touchStart.current)} onTouchEnd={finishTouch} onTouchCancel={stopTouch}>
        <div className={`flex h-52 bg-black ${drag !== null || jump ? '' : 'transition-transform duration-300 ease-out'}`} style={{ transform: `translateX(${-(index + 1) * slideWidth + (width - slideWidth) / 2 + (drag ?? 0)}px)` }}>
          {[banners[count - 1], ...banners, banners[0]].map((banner, i) => <HomeBannerSlide key={i} banner={banner} isCenter={i === index + 1} width={slideWidth} adClickToWatch={adClickToWatch} onClick={() => i === index + 1 ? onBannerClick(banner) : move(i < index + 1 ? -1 : 1)} />)}
        </div>
      </div>
      <div className="flex justify-center gap-2 mt-3">{banners.map((banner, i) => <button key={i} type="button" aria-label={banner.name} aria-current={i === index} onClick={() => setIndex(i)} className={`h-2 rounded-full transition-all ${i === index ? 'bg-cyan-400 w-4' : 'bg-gray-600 w-2'}`} />)}</div>
    </div>
  );
}