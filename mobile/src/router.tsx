import { useSyncExternalStore, type AnchorHTMLAttributes } from "react";

function path() {
  return window.location.hash.slice(1) || "/cards";
}

const changed = "igemoyak-route";

function subscribe(refresh: () => void) {
  window.addEventListener("hashchange", refresh);
  window.addEventListener("popstate", refresh);
  window.addEventListener(changed, refresh);
  return () => {
    window.removeEventListener("hashchange", refresh);
    window.removeEventListener("popstate", refresh);
    window.removeEventListener(changed, refresh);
  };
}

export function usePath() {
  return useSyncExternalStore(subscribe, path, () => "/cards");
}

function navigate(href: string, replace = false) {
  if (!href.startsWith("/") || href.startsWith("//")) return;
  if (path() === href) return;
  if (replace) window.history.replaceState(null, "", "#" + href);
  else window.history.pushState(null, "", "#" + href);
  window.scrollTo(0, 0);
  window.dispatchEvent(new Event(changed));
}

const router = {
  push: (href: string) => navigate(href),
  replace: (href: string) => navigate(href, true),
  back: () => window.history.back(),
};

export function useRouter() {
  return router;
}

type LinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
  prefetch?: boolean;
  replace?: boolean;
};

export default function Link({ href, prefetch: _prefetch, replace, onClick, ...props }: LinkProps) {
  return (
    <a {...props} href={"#" + href} onClick={event => {
      onClick?.(event);
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      navigate(href, replace);
    }} />
  );
}
