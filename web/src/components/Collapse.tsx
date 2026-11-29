import type { ReactNode } from "react";

/**
 * Animated accordion body (grid rows 0fr -> 1fr, see `.collapse` in styles.css). The content stays mounted;
 * while closed it is `inert` and `visibility:hidden` (after the collapse ends), so it is out of the tab order
 * and the accessibility tree. Keep focusable ancestors' rings inset (they are), because the inner box clips.
 */
export default function Collapse({ open, id, children }: { open: boolean; id?: string; children: ReactNode }) {
  // React 18 has no `inert` prop; an empty-string attribute is how it renders.
  const inert = open ? {} : ({ inert: "" } as Record<string, string>);
  return (
    <div id={id} className={`collapse${open ? " open" : ""}`} {...inert}>
      <div className="collapse-inner">{children}</div>
    </div>
  );
}
