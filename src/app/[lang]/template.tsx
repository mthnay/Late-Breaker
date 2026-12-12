import { ViewTransition } from "react";

/**
 * Re-mounts on every navigation, so the page content can animate between routes
 * (diagonal "broadcast wipe" in globals.css). The header and footer live in the layout and stay put.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page-enter" exit="page-exit" default="none">
      {children}
    </ViewTransition>
  );
}
