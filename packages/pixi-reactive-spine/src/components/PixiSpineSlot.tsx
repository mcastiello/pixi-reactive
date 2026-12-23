import { Container } from 'pixi.js';
import { AnimationContext, ParentContext, RenderingContext } from '@mcastiello/pixi-reactive';
import { type PropsWithChildren, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { PixiSpineSlotProps } from '../props';
import { useSpine } from '../spineContext';

/** Mounts React children in a Pixi container that follows a named or indexed Spine slot. */
export function PixiSpineSlot({ slot, followAttachmentTimeline, followSlotColor, children }: PropsWithChildren<PixiSpineSlotProps>) {
  const spine = useSpine();
  const parent = useContext(ParentContext);
  const { frameId } = useContext(AnimationContext);
  const { update } = useContext(RenderingContext);
  const [container] = useState(/** Creates one container to own the slot's descendants across asset changes. */ () => new Container());
  const mounted = useRef(false);

  useEffect(/** Owns the slot container and handles StrictMode's effect replay. */ () => {
    mounted.current = true;
    return /** Waits for any effect replay before destroying the container. */ () => {
      mounted.current = false;
      queueMicrotask(/** Disposes the slot container once React has released it. */ () => {
        if (!mounted.current && !container.destroyed) container.destroy();
      });
    };
  }, [container]);

  useLayoutEffect(/** Registers the native slot object and flushes the initial slot pose. */ () => {
    if (!spine) return;
    const target = typeof slot === 'string' ? spine.skeleton.findSlot(slot) : spine.skeleton.slots[slot];
    if (!target) return;
    spine.addSlotObject(target, container, { followAttachmentTimeline, followSlotColor });
    spine.update(0);
    update();
    return /** Detaches this slot object without removing a later replacement. */ () => {
      if (!spine.destroyed && spine.getSlotObject(target) === container) {
        spine.removeSlotObject(target);
        spine.update(0);
        update();
      }
    };
  }, [spine, slot, container, followAttachmentTimeline, followSlotColor, update]);

  const context = useMemo(/** Publishes the slot's local origin and current world transform to React children. */ () => {
    const { a, b, c, d, tx, ty } = container.worldTransform;
    return { ...parent, parent: container, x: tx, y: ty, left: 0, top: 0, transform: [a, b, c, d, tx, ty] };
  }, [container, parent, frameId]);

  return <ParentContext.Provider value={context}>{children}</ParentContext.Provider>;
}
