import { computed, onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue';

/** Decorative motion is useful only while its element and document are visible. */
export function useMotionVisibility(target: Ref<HTMLElement | undefined>, enabled: () => boolean = () => true) {
    const intersects = ref(false);
    const documentVisible = ref(true);
    const reducedMotion = ref(false);
    const canAnimate = computed(() => enabled() && intersects.value && documentVisible.value && !reducedMotion.value);
    let observer: IntersectionObserver | undefined;
    let preference: MediaQueryList | undefined;
    const updateVisibility = () => { documentVisible.value = document.visibilityState === 'visible'; };
    const updatePreference = () => { reducedMotion.value = preference?.matches ?? false; };

    onMounted(() => {
        updateVisibility();
        preference = window.matchMedia('(prefers-reduced-motion: reduce)');
        updatePreference();
        preference.addEventListener('change', updatePreference);
        document.addEventListener('visibilitychange', updateVisibility);
        observer = new IntersectionObserver(([entry]) => { intersects.value = entry.isIntersecting; });
        if (target.value) observer.observe(target.value);
    });
    watch(target, (element, previous) => {
        if (!observer) return;
        if (previous) observer.unobserve(previous);
        intersects.value = false;
        if (element) observer.observe(element);
    }, { flush: 'post' });
    onBeforeUnmount(() => {
        observer?.disconnect();
        preference?.removeEventListener('change', updatePreference);
        document.removeEventListener('visibilitychange', updateVisibility);
    });
    return canAnimate;
}
