// Tab bar: Home, one tab per open drawing, and "+" for a new drawing.
import React, { useEffect, useRef } from 'react';
import { nameOf } from './nameOf.js';

export default function TabBar({ tabs, active, onSelect, onClose, onNew }) {
  const bar = useRef(null);
  // With many tabs the bar scrolls; keep the active one in view.
  useEffect(() => {
    bar.current.querySelector('.tab.active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [active, tabs.length]);

  return (
    <nav className="tabbar">
      <button className={active === null ? 'home-tab active' : 'home-tab'} title="Home"
        onClick={() => onSelect(null)}>⌂</button>
      <div className="tabs" ref={bar}>
        {tabs.map((t) => (
          <div key={t.id} className={t.id === active ? 'tab active' : 'tab'} title={nameOf(t.file)}
            // Middle click closes. preventDefault stops Linux pasting / Windows autoscroll.
            onMouseDown={(e) => e.button === 1 && e.preventDefault()}
            onAuxClick={(e) => e.button === 1 && onClose(t.id)}>
            <button className="tab-name" onClick={() => onSelect(t.id)}>{nameOf(t.file)}</button>
            <button className="tab-close" title="Close tab (Ctrl+W)" onClick={() => onClose(t.id)}>×</button>
          </div>
        ))}
      </div>
      <button className="new-tab" title="New drawing" onClick={onNew}>+</button>
    </nav>
  );
}
