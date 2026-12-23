import { type Bone, Skin, type Slot } from '@esotericsoftware/spine-core';
import { SpineDebugRenderer, type Spine } from '@esotericsoftware/spine-pixi-v8';
import { useEffect, type RefObject } from 'react';
import type { PixiSpineProps } from './props';

/** Resolves the selected skins in composition order, skipping names absent from the current asset. */
function resolveSkin(spine: Spine, primary: string | undefined, names: readonly string[] | undefined) {
  const { data } = spine.skeleton;
  const selected: Skin[] = [];
  for (const name of [primary, ...(names ?? [])]) {
    const skin = name === undefined ? null : data.findSkin(name);
    if (skin) selected.push(skin);
  }
  if (selected.length < 2) return selected[0] ?? null;

  const composed = new Skin('pixi-reactive-composed');
  for (const skin of selected) composed.addSkin(skin);
  return composed;
}

type BonePosition = { x: number; y: number };
type BoneOverride = { baseline: BonePosition; applied: BonePosition };
type SlotAttachment = Slot['appliedPose']['attachment'];
type AttachmentOverride = {
  attachment: SlotAttachment;
  sequenceIndex: number;
  deform: number[];
  applied: SlotAttachment;
};

/** Applies controlled attachments and bones to the visible pose after animation timelines have run. */
function applyOverrides(
  spine: Spine,
  attachments: PixiSpineProps['attachments'],
  bones: PixiSpineProps['bones'],
  slotOverrides: Map<Slot, AttachmentOverride>,
  boneOverrides: Map<Bone, BoneOverride>,
) {
  for (const [name, placeholder] of Object.entries(attachments ?? {})) {
    const slot = spine.skeleton.findSlot(name);
    if (!slot) continue;
    const attachment = placeholder === null ? null : spine.skeleton.getAttachment(slot.data.index, placeholder);
    if (placeholder !== null && !attachment) continue;
    const pose = slot.appliedPose;
    const previous = slotOverrides.get(slot);
    if (previous && pose.attachment === previous.applied) {
      previous.applied = attachment;
    } else {
      slotOverrides.set(slot, {
        attachment: pose.attachment,
        sequenceIndex: pose.sequenceIndex,
        deform: [...pose.deform],
        applied: attachment,
      });
    }
    pose.setAttachment(attachment);
  }
  for (const [name, position] of Object.entries(bones ?? {})) {
    const bone = spine.skeleton.findBone(name);
    if (!bone) continue;
    const previous = boneOverrides.get(bone);
    const { x, y } = bone.pose;
    // The applied pose can alias the animation pose. Preserve the last position that was not set by this override.
    const baseline = previous && x === previous.applied.x && y === previous.applied.y ? previous.baseline : { x, y };
    spine.setBonePosition(bone, position);
    const applied = { x: bone.appliedPose.x, y: bone.appliedPose.y };
    bone.pose.x = applied.x;
    bone.pose.y = applied.y;
    boneOverrides.set(bone, { baseline, applied });
  }
}

/** Restores only the properties previously overridden by React, leaving the rest of the pose alone. */
function restoreOverrides(slotOverrides: Map<Slot, AttachmentOverride>, boneOverrides: Map<Bone, BoneOverride>) {
  for (const [slot, previous] of slotOverrides) {
    const pose = slot.appliedPose;
    if (pose.attachment === previous.applied) {
      pose.setAttachment(previous.attachment);
      pose.sequenceIndex = previous.sequenceIndex;
      pose.deform.splice(0, pose.deform.length, ...previous.deform);
    }
  }
  for (const [bone, { baseline, applied }] of boneOverrides) {
    if (bone.pose.x === applied.x && bone.pose.y === applied.y) {
      bone.pose.x = baseline.x;
      bone.pose.y = baseline.y;
    }
  }
}

/** Applies rig configuration and maintains a valid visible pose after changes made while idle. */
export function useSpineRig(spine: Spine | undefined, props: RefObject<PixiSpineProps>, values: PixiSpineProps, redraw: () => void) {
  const { skin, skins, attachments, bones, debug, boundsProvider, onBeforeUpdateWorldTransforms, onAfterUpdateWorldTransforms } = values;
  const skinsKey = JSON.stringify(skins);
  const overridesKey = JSON.stringify([attachments, bones]);
  const hasWorldCallbacks = Boolean(onBeforeUpdateWorldTransforms || onAfterUpdateWorldTransforms);

  useEffect(/** Updates bounds and diagnostic rendering on the existing instance. */ () => {
    if (!spine) return;
    spine.boundsProvider = boundsProvider;
    spine.debug = debug === true ? new SpineDebugRenderer() : debug || undefined;
    redraw();
  }, [spine, boundsProvider, debug, redraw]);

  useEffect(/** Rebuilds the slot pose after choosing or composing skins. */ () => {
    if (!spine) return;
    spine.skeleton.setSkin(resolveSkin(spine, skin, skins));
    spine.skeleton.setupPoseSlots();
    spine.update(0);
    redraw();
  }, [spine, skin, skinsKey, redraw]);

  useEffect(/** Applies controlled pose overrides around the runtime's world transform update. */ () => {
    if (!spine) return;
    const before = spine.beforeUpdateWorldTransforms;
    const after = spine.afterUpdateWorldTransforms;
    const slotOverrides = new Map<Slot, AttachmentOverride>();
    const boneOverrides = new Map<Bone, BoneOverride>();
    /** Retains the native hook and applies custom transforms before resolving constraints. */
    const apply = (instance: Spine) => {
      before.call(instance, instance);
      props.current.onBeforeUpdateWorldTransforms?.(instance);
      applyOverrides(instance, attachments, bones, slotOverrides, boneOverrides);
    };
    /** Reports the resolved world pose to the caller. */
    const notify = (instance: Spine) => {
      after.call(instance, instance);
      props.current.onAfterUpdateWorldTransforms?.(instance);
    };
    if (attachments || bones || hasWorldCallbacks) {
      spine.beforeUpdateWorldTransforms = apply;
      spine.afterUpdateWorldTransforms = notify;
    }
    spine.update(0);
    redraw();

    return /** Removes this hook and restores any pose properties it controlled. */ () => {
      if (spine.destroyed) return;
      if (spine.beforeUpdateWorldTransforms === apply) spine.beforeUpdateWorldTransforms = before;
      if (spine.afterUpdateWorldTransforms === notify) spine.afterUpdateWorldTransforms = after;
      restoreOverrides(slotOverrides, boneOverrides);
    };
  }, [spine, props, overridesKey, hasWorldCallbacks, redraw]);
}
