// The cm-chessboard stylesheet. The chess pages import this module rather than the
// stylesheet itself: a stylesheet import inside a .svelte script stops Vitest from
// loading the component's own style block (the page tests then fail with a Tailwind
// CssSyntaxError).
import 'cm-chessboard/assets/chessboard.css';
