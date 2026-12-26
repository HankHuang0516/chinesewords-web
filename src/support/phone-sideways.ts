/** 手機橫放：平板和電腦的高度都超過 500，不算。 */
export const SIDEWAYS_QUERY = '(orientation: landscape) and (max-height: 499px)';
export const ROTATE_NOTICE = '請把手機轉直';
export const phoneSideways = () => typeof window !== 'undefined' && (window.matchMedia?.(SIDEWAYS_QUERY)?.matches ?? false);
