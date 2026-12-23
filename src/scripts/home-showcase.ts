import Swiper from 'swiper';
import { EffectFade, Autoplay } from 'swiper/modules';

export function createShowcase(element: HTMLElement) {
  return new Swiper(element, {
    modules: [EffectFade, Autoplay],
    effect: 'fade',
    fadeEffect: { crossFade: true },
    speed: 1400,
    loop: true,
    autoplay: { enabled: false, delay: 4600, disableOnInteraction: false },
  });
}
