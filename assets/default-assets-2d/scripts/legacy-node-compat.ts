import { Button, Contact2DType, Joint2D, MouseJoint2D, SpringJoint2D, System, rendering, macro, Mesh, Prefab, Quat, geometry, DirectionalLight, SphereLight, SpotLight, Light, EffectAsset, EventMouse, EventTouch, Sprite, Asset, loader, resources, JsonAsset, TextAsset, AssetManager, assetManager, AudioClip, ImageAsset, Intersection2D, ResolutionPolicy, sp, UISkew, AudioSource, Event, Game, game, Label, PhysicsSystem2D, Scheduler, SpriteFrame, sys, Texture2D, Touch, Widget } from 'cc';
import { Animation, AnimationClip, AnimationState, isValid, RichText, EditBox, Layout, Camera, Canvas, Collider, Collider2D, Component, EventTarget, input, Layers, MeshRenderer, ParticleSystem, RigidBody, RigidBody2D, SkeletalAnimation, UIMeshRenderer, Vec4, Color, director, Director, find, Material, Node, PhysicsSystem, Rect, Renderer, easing, RenderRoot2D, Size, SkinnedMeshRenderer, Mask, BitmapFont, Toggle, Tween, UIOpacity, UIRenderer, UITransform, Vec2, Vec3, view, cclegacy, gfx, ParticleSystem2D, renderer as renderScene } from 'cc';
import { Gradient, Graphics, Mat4, RenderTexture, TweenSystem, dragonBones, pseudoRandom, screen } from 'cc';
import { type Scene, SceneAsset, SpriteAtlas, VideoPlayer } from 'cc';
import { TiledLayer, TiledMap, TiledObjectGroup } from 'cc';
import { EDITOR } from 'cc/env';
// Per-scene 2.x design resolution (generated next to this file by the migration tool).
import './legacy-scene-resolution';

// Creator 2.x enabled half-texel insets for tilesets by default.
TiledMap?.prototype.enableTexelOffset?.(true);

const normalizedTileSheets = new WeakSet<object>();
function restoreTileSheetUVs (grids: Parameters<TiledLayer['init']>[4]) {
    if (normalizedTileSheets.has(grids)) return;
    normalizedTileSheets.add(grids);
    for (const grid of grids.values()) {
        const { texture, spriteFrame, tileset } = grid;
        if (!spriteFrame || spriteFrame.rotated || tileset.collection || tileset.imageOffset) continue;
        const size = spriteFrame.getOriginalSize();
        const rect = spriteFrame.getRect();
        // 2.x sampled tiles from the whole texture. A trimmed SpriteFrame for the same sheet
        // shifts the 3.x grid origin even though TMX coordinates still address the original image.
        if (size.width !== texture.width || size.height !== texture.height || (rect.width === size.width && rect.height === size.height)) continue;
        const insetX = Math.min(0.5, Math.max(0, (grid.width - (grid.r - grid.l) * texture.width) / 2));
        const insetY = Math.min(0.5, Math.max(0, (grid.height - (grid.b - grid.t) * texture.height) / 2));
        grid.l = (grid.x + insetX) / texture.width;
        grid.r = (grid.x + grid.width - insetX) / texture.width;
        grid.t = (grid.y + insetY) / texture.height;
        grid.b = (grid.y + grid.height - insetY) / texture.height;
        grid.cx = (grid.l + grid.r) / 2;
        grid.cy = (grid.t + grid.b) / 2;
    }
}

if (TiledLayer?.prototype.init) {
    const init = TiledLayer.prototype.init;
    TiledLayer.prototype.init = function (...args: Parameters<typeof init>) {
        restoreTileSheetUVs(args[4]);
        init.apply(this, args);
    };
}

if (TiledObjectGroup) {
    const groups = TiledObjectGroup.prototype;
    const init = groups._init;
    const normalized = new WeakSet<object>();
    groups._init = function (groupInfo, mapInfo, grids) {
        restoreTileSheetUVs(grids);
        if (!normalized.has(grids)) {
            normalized.add(grids);
            grids.forEach((grid) => {
                const frame = grid.spriteFrame;
                if (!grid.tileset.collection || !frame || frame.rotated) return;
                const { width, height } = frame.getOriginalSize();
                if (grid.texture.width !== width || grid.texture.height !== height || width <= 1 || height <= 1) return;
                // Image collections use the full source image in 2.x, including
                // transparent margins, with the usual half-texel inset.
                grid._rect = new Rect(0.5, 0.5, width - 1, height - 1);
            });
        }
        init.call(this, groupInfo, mapInfo, grids);
    };
}

declare module 'cc' {
    interface TiledLayer {
        getTileGIDAt(position: Vec2): number | null;
        getTileFlagsAt(position: Vec2): number | null;
        setTileGIDAt(gid: number, position: Vec2, flags?: number): void;
    }
}

// The 3.x tile flag and GID APIs accept coordinates as separate arguments.
if (TiledLayer) {
    const layer = TiledLayer.prototype;
    const { getTileGIDAt, getTileFlagsAt, setTileGIDAt } = layer;
    layer.getTileGIDAt = function (x: number | Vec2, y?: number) {
        return typeof x === 'number' ? getTileGIDAt.call(this, x, y) : getTileGIDAt.call(this, x.x, x.y);
    };
    layer.getTileFlagsAt = function (x: number | Vec2, y?: number) {
        return typeof x === 'number' ? getTileFlagsAt.call(this, x, y) : getTileFlagsAt.call(this, x.x, x.y);
    };
    layer.setTileGIDAt = function (gid: number, x: number | Vec2, y?: number, flags?: number) {
        if (typeof x === 'number') setTileGIDAt.call(this, gid, x, y, flags);
        else setTileGIDAt.call(this, gid, x.x, x.y, y);
    };
}

const RAW_ASSET = /^(?:[.][/])?res[/]raw-assets[/]resources[/](.+?)([.][a-z0-9]+)$/i;

const stableUpdateIterators = new WeakSet<object>();

/** Opt in when gameplay enables or disables components from inside update/lateUpdate. */
export function keepLegacyComponentUpdateOrder (): void {
    const scheduler = (director as any)?._compScheduler;
    if (!scheduler) return;
    for (const invoker of [scheduler.updateInvoker, scheduler.lateUpdateInvoker]) {
        const iterator = invoker?._zero;
        if (!iterator?.fastRemove || !iterator.remove || stableUpdateIterators.has(iterator)) continue;
        stableUpdateIterators.add(iterator);
        const fastRemove = iterator.fastRemove;
        // Swap-removing an earlier entry can repeat the current callback and skip the last one.
        iterator.fastRemove = function (this: typeof iterator, component: Component) {
            if (scheduler._updating) this.remove(component);
            else fastRemove.call(this, component);
        };
    }
}

const legacy2DOverlapWorlds = new WeakSet<PhysicsSystem2D>();

/** Run the builtin overlap world in the scheduler phase used by the 2.x collision manager. */
export function stepLegacy2DCollisionsBeforeLateUpdate (): void {
    if (!PhysicsSystem2D?.PHYSICS_BUILTIN) return;
    const physics = PhysicsSystem2D.instance;
    if (!physics || legacy2DOverlapWorlds.has(physics)) return;
    legacy2DOverlapWorlds.add(physics);
    const scheduler = director.getScheduler();
    const postUpdate = physics.postUpdate;

    // 2.x sampled animation before the collision manager and then advanced timers.
    const animation = director.getSystem('animation');
    if (animation && animation.priority <= scheduler.priority) {
        director.unregisterSystem(animation);
        director.registerSystem(animation.id, animation, scheduler.priority + 1);
    }

    // The builtin world only tests overlaps. Schedule one check before timers so a timer
    // started by a collision callback receives its initial tick in this frame, as in 2.x.
    const overlaps = {
        update () {
            const step = physics.fixedTimeStep;
            (physics as any)._accumulator = step;
            postUpdate.call(physics, step);
        },
    };
    Scheduler.enableForTarget(overlaps);
    scheduler.scheduleUpdate(overlaps, 0, false);
    physics.postUpdate = () => {};
}

/** Enable before scene activation when Spine events drive component update logic. */
export function stepLegacySpineWithComponents (): void {
    const skeleton = sp?.Skeleton?.prototype as (sp.Skeleton & { update?: (dt: number) => void }) | undefined;
    const spineSystem = (cclegacy as any).internal?.SpineSkeletonSystem;
    if (!skeleton || skeleton.update || !spineSystem?.getInstance) return;

    const system = spineSystem.getInstance();
    if (typeof system.postUpdate !== 'function' || typeof skeleton.updateAnimation !== 'function') return;
    skeleton.update = function (this: sp.Skeleton, dt: number) {
        if (this.skeletonData) this.updateAnimation(dt);
    };
    system.postUpdate = () => {};
}

// Creator 2 converted both positions to design space before subtracting them.
// Preserve that operation order for inputs that feed a sensitive physics simulation.
function legacyUIDelta(this: Pick<Touch, 'getUILocation' | 'getUIPreviousLocation'>, out?: Vec2): Vec2 {
    return this.getUILocation(out).subtract(this.getUIPreviousLocation());
}

/**
 * Cocos Creator 2.x Node API compatibility, generated by tools/cocos-2x-migrate.
 * Keeps migrated gameplay code running on Creator 3.8 while it is ported to the
 * native 3.x APIs (UITransform / UIOpacity / renderer color). Prefer the 3.x API
 * in new code; each accessor documents its replacement.
 */
declare module 'cc' {
    interface Animation {
        /** @deprecated Retains the 2.x layered playback behavior. */
        playAdditive(name?: string, startTime?: number): AnimationState | null;
    }
    interface Texture2D {
        /** @deprecated 2.x: assign an ImageAsset to image. */
        initWithElement(element: HTMLImageElement | HTMLCanvasElement | ImageBitmap): boolean;
        /** @deprecated 2.x: use reset and uploadData. */
        initWithData(data: ArrayBufferView, format: number, width: number, height: number): boolean;
    }
    interface Camera {
        /** @deprecated Orthographic zoom backed by orthoHeight. */
        zoomRatio: number;
    }
    interface Touch {
        getLegacyUIDelta(out?: Vec2): Vec2;
    }
    interface EventTouch {
        getLegacyUIDelta(out?: Vec2): Vec2;
    }
    interface EventMouse {
        getLegacyUIDelta(out?: Vec2): Vec2;
    }
    interface Node {
        /** @deprecated Legacy clockwise rotation in degrees. */
        setRotation(degrees: number): void;
        /** @deprecated Backed by the UISkew component. */
        skewX: number;
        /** @deprecated Backed by the UISkew component. */
        skewY: number;
        /** @deprecated 2.x: use getComponent(UITransform).width */
        width: number;
        /** @deprecated 2.x: use getComponent(UITransform).height */
        height: number;
        /** @deprecated 2.x: use getComponent(UITransform).anchorX */
        anchorX: number;
        /** @deprecated 2.x: use getComponent(UITransform).anchorY */
        anchorY: number;
        /** @deprecated 2.x: use getComponent(UIOpacity).opacity */
        opacity: number;
        /** @deprecated 2.x: use the renderer component color (Sprite/Label...) */
        color: Color;
        /** @deprecated 2.x: use scale.x / setScale */
        scaleX: number;
        /** @deprecated 2.x: use scale.y / setScale */
        scaleY: number;
        /** @deprecated 2.x overload keeps the existing local Z coordinate. */
        setPosition(position: Readonly<Vec2> | Readonly<Vec3>): void;
        getPositionX(): number;
        getPositionY(): number;
        setPositionX(x: number): void;
        setPositionY(y: number): void;
        /** @deprecated 2.x scalar or XY overload, normalized by the compatibility runtime. */
        setScale(x: number, y?: number): void;
        /** @deprecated 2.x overload keeps the existing local Z scale. */
        setScale(scale: Readonly<Vec2>): void;
        /** @deprecated 2.x: use setSiblingIndex / UITransform.priority */
        zIndex: number;
        sortAllChildren(): void;
        /** @deprecated 2.x: use addChild(child), then set the name and sibling order. */
        addChild(child: Node, zIndex: number | undefined, name?: string): void;
        /** @deprecated 2.x: use getComponent(UITransform).contentSize */
        getContentSize(): Size;
        /** @deprecated 2.x: use getComponent(UITransform).setContentSize */
        setContentSize(size: Size | number, height?: number): void;
        /** @deprecated 2.x: use getComponent(UITransform).anchorPoint */
        getAnchorPoint(): Vec2;
        /** @deprecated 2.x: use getComponent(UITransform).setAnchorPoint */
        setAnchorPoint(point: Vec2 | number, y?: number): void;
        /** @deprecated 2.x: use getComponent(UITransform).convertToWorldSpaceAR */
        convertToWorldSpaceAR(point: Vec2 | Vec3, out?: Vec3): Vec3;
        /** @deprecated 2.x: use getComponent(UITransform).convertToNodeSpaceAR */
        convertToNodeSpaceAR(point: Vec2 | Vec3, out?: Vec3): Vec3;
        /** @deprecated 2.x: use getComponent(UITransform).getBoundingBox */
        getBoundingBox(): Rect;
        /** @deprecated 2.x: use getComponent(UITransform).getBoundingBoxToWorld */
        getBoundingBoxToWorld(): Rect;
        /** @deprecated 2.x: use children.length */
        readonly childrenCount: number;
        /** @deprecated 2.x: use scale.z / setScale */
        scaleZ: number;
        /** @deprecated 2.x: use Tween.stopAllByTarget(node) */
        stopAllActions(): void;
        /** @deprecated 2.x: use Tween.stopAllByTarget(node) and unscheduleAllCallbacks() */
        cleanup(): void;
        /** @deprecated 2.x: stop actions on the detached subtree when cleanup is true. */
        removeFromParent(cleanup: boolean): void;
        removeChild(child: Node, cleanup: boolean): void;
        removeAllChildren(cleanup: boolean): void;
    }
    interface Canvas {
        /** @deprecated 2.x: use view.setDesignResolutionSize with the resolution policy. */
        fitWidth: boolean;
        /** @deprecated 2.x: use view.setDesignResolutionSize with the resolution policy. */
        fitHeight: boolean;
    }
    interface Collider2D {
        /** @deprecated 2.x collision-manager view of the collider's world geometry. */
        readonly world: {
            readonly points: readonly Readonly<Vec2>[];
            readonly aabb: Readonly<Rect>;
            readonly preAabb: Readonly<Rect>;
            readonly radius?: number;
            readonly position?: Readonly<Vec2>;
        };
    }
    interface Vec2 {
        /** @deprecated 2.x (returns a new vector): use clone().subtract(v) */
        sub(v: Vec2, out?: Vec2): Vec2;
        /** @deprecated 2.x (returns a new vector): use clone().multiplyScalar(n) */
        mul(n: number, out?: Vec2): Vec2;
        /** @deprecated 2.x (returns a new vector): use clone().multiplyScalar(1 / n) */
        div(n: number, out?: Vec2): Vec2;
        /** @deprecated 2.x (returns a new vector): use clone().multiply(v) */
        scale(v: Vec2, out?: Vec2): Vec2;
        /** @deprecated 2.x (returns a new vector): use clone().negative() */
        neg(out?: Vec2): Vec2;
        /** @deprecated 2.x: use length() */
        mag(): number;
        /** @deprecated 2.x: use lengthSqr() */
        magSqr(): number;
        /** @deprecated 2.x: use length() */
        len(): number;
        /** @deprecated 2.x: use add(v) (mutates) */
        addSelf(v: Vec2): Vec2;
        /** @deprecated 2.x: use subtract(v) */
        subSelf(v: Vec2): Vec2;
        /** @deprecated 2.x: use multiplyScalar(n) */
        mulSelf(n: number): Vec2;
        /** @deprecated 2.x: use multiplyScalar(1 / n) */
        divSelf(n: number): Vec2;
        /** @deprecated 2.x: use multiply(v) */
        scaleSelf(v: Vec2): Vec2;
        /** @deprecated 2.x: use negative() */
        negSelf(): Vec2;
        /** @deprecated 2.x: use normalize() (mutates) */
        normalizeSelf(): Vec2;
        /** @deprecated 2.x: use rotate(radians) (mutates) */
        rotateSelf(radians: number): Vec2;
    }
    interface Vec3 {
        /** @deprecated Legacy 2D offsets leave z unchanged. */
        add(v: Readonly<Vec2>): this;
        /** @deprecated 2.x (returns a new vector): use clone().subtract(v) */
        sub(v: Readonly<Vec2 | Vec3>, out?: Vec3): Vec3;
        /** @deprecated 2.x (returns a new vector): use clone().multiplyScalar(n) */
        mul(n: number, out?: Vec3): Vec3;
        /** @deprecated 2.x (returns a new vector): use clone().multiplyScalar(1 / n) */
        div(n: number, out?: Vec3): Vec3;
        /** @deprecated 2.x (returns a new vector): use clone().negative() */
        neg(out?: Vec3): Vec3;
        /** @deprecated 2.x: use length() */
        mag(): number;
        /** @deprecated 2.x: use lengthSqr() */
        magSqr(): number;
        /** @deprecated 2.x: use length() */
        len(): number;
        /** @deprecated 2.x: use add(v) (mutates) */
        addSelf(v: Vec3): Vec3;
        /** @deprecated 2.x: use subtract(v) */
        subSelf(v: Vec3): Vec3;
        /** @deprecated 2.x: use multiplyScalar(n) */
        mulSelf(n: number): Vec3;
        /** @deprecated 2.x: use multiplyScalar(1 / n) */
        divSelf(n: number): Vec3;
        /** @deprecated 2.x: use negative() */
        negSelf(): Vec3;
        /** @deprecated 2.x: use normalize() (mutates) */
        normalizeSelf(): Vec3;
    }
    interface Color {
        /** @deprecated 2.x: use r */
        getR(): number;
        /** @deprecated 2.x: use g */
        getG(): number;
        /** @deprecated 2.x: use b */
        getB(): number;
        /** @deprecated 2.x: use a */
        getA(): number;
        /** @deprecated 2.x: assign r */
        setR(value: number): Color;
        /** @deprecated 2.x: assign g */
        setG(value: number): Color;
        /** @deprecated 2.x: assign b */
        setB(value: number): Color;
        /** @deprecated 2.x: assign a */
        setA(value: number): Color;
    }
    interface Camera {
        /** @deprecated 2.x: use orthoHeight */
        orthoSize: number;
        /** @deprecated 2.x: use clearColor */
        backgroundColor: Color;
        /** @deprecated 2.x: use screenToWorld */
        getScreenToWorldPoint(screen: Vec2 | Vec3, out?: Vec3): Vec3;
        /** @deprecated 2.x: use worldToScreen */
        getWorldToScreenPoint(world: Vec3, out?: Vec3): Vec3;
        /** @deprecated Legacy screen positions are in design-resolution coordinates. */
        getRay(screen: Vec2): geometry.Ray;
    }
    interface Animation {
        /** 2.x returned the playing state: kept so `anim.play(name).wrapMode = ...` still works. */
        play(name?: string, startTime?: number): AnimationState;
        /** @deprecated 2.x: use clips */
        getClips(): AnimationClip[];
        /** @deprecated 2.x: use getState(name) */
        getAnimationState(name: string): AnimationState;
        /** @deprecated 2.x: use getState(name).setTime(time) */
        setCurrentTime(time: number, name?: string): void;
        /** @deprecated 2.x: use getState(name).stop() */
        stop(name: string): void;
        /** @deprecated 2.x: use getState(name).pause() */
        pause(name: string): void;
        /** @deprecated 2.x: use getState(name).resume() */
        resume(name: string): void;
        /** @deprecated 2.x: the clip of the last play() call (or defaultClip) */
        readonly currentClip: AnimationClip | null;
    }
    interface Toggle {
        /** @deprecated 2.x: use isChecked = true */
        check(): void;
        /** @deprecated 2.x: use isChecked = false */
        uncheck(): void;
    }
    interface SkinnedMeshRenderer {
        /** @deprecated 2.x: use skinningRoot */
        rootBone: Node | null;
    }
    interface UIRenderer {
        /** @deprecated 2.x: use sharedMaterials */
        getMaterials(): (Material | null)[];
    }
    interface MeshRenderer {
        /** @deprecated 2.x: use getMaterialInstance(i) */
        getMaterials(): (Material | null)[];
        /** @deprecated 2.x: use receiveShadow */
        receiveShadows: boolean;
        /** @deprecated 2.x dynamic batching switch: use USE_INSTANCING on the material */
        enableAutoBatch: boolean;
    }
    interface Mesh {
        /** @deprecated 2.x: use struct.primitives */
        readonly subDatas: any[];
    }
    interface Quat {
        /** @deprecated 2.x: use Quat.toEuler(out, q) */
        toEuler(out?: Vec3): Vec3;
        /** @deprecated 2.x: use Quat.fromEuler(out, x, y, z) */
        fromEuler(euler: Vec3): Quat;
    }
    interface ParticleSystem {
        /** @deprecated 2.x: use startRotationZ */
        startRotation: any;
        /** @deprecated 2.x: use startSizeX */
        startSize: any;
        /** @deprecated 2.x: use renderer.velocityScale */
        velocityScale: number;
        /** @deprecated 2.x: use renderer.lengthScale */
        lengthScale: number;
        /** @deprecated 2.x: use renderer.renderMode */
        renderMode: number;
    }
    interface Button {
        /** @deprecated 2.x: use Sprite.grayscale */
        enableAutoGrayEffect: boolean;
    }
    interface Camera {
        /** @deprecated 2.x: use projection */
        ortho: boolean;
    }
    interface Material {
        /** @deprecated 2.x: use initialize({ defines }) or MaterialInstance.recompileShaders */
        define(name: string, value: any, passIdx?: number, force?: boolean): void;
        /** @deprecated 2.x */
        getDefine(name: string, passIdx?: number): any;
        /** @deprecated 2.x: use passes */
        readonly effect: any;
    }
    namespace Material {
        /** @deprecated 2.x: use new Material() + initialize() */
        function create(effect: any, techniqueIndex?: number): Material;
        /** @deprecated 2.x: use new Material() + initialize({ effectName }) */
        function createWithBuiltin(name: string, techniqueIndex?: number): Material;
    }
    interface Light {
        /** @deprecated 2.x: use illuminance (directional), luminance (sphere, spot) or scene.globals.ambient */
        intensity: number;
    }
    interface PhysicsSystem2D {
        /** @deprecated 2.x: use enable */
        enabled: boolean;
        /** 2.x stepped once per game frame until the accumulator was explicitly enabled. */
        enabledAccumulator: boolean;
    }
    interface PhysicsSystem {
        /** @deprecated 2.x: use enable */
        enabled: boolean;
    }
}

function transformOf(node: Node): UITransform {
    return node.getComponent(UITransform) || node.addComponent(UITransform);
}

function toVec3(point: Vec2 | Vec3): Vec3 {
    return new Vec3(point.x, point.y, (point as Vec3).z || 0);
}

function defineProperty(name: string, get: (node: Node) => any, set: (node: Node, value: any) => void) {
    if (name in Node.prototype) {
        return;
    }
    Object.defineProperty(Node.prototype, name, {
        configurable: true,
        enumerable: false,
        get() { return get(this as Node); },
        set(value: any) { set(this as Node, value); },
    });
}

// force: replace an engine-deprecated method that warns on every call.
function defineMethod(name: string, fn: (this: Node, ...args: any[]) => any, force = false) {
    if (force || !(name in Node.prototype)) {
        Object.defineProperty(Node.prototype, name, { configurable: true, enumerable: false, writable: true, value: fn });
    }
}

defineProperty('width', (node) => node.getComponent(UITransform)?.width ?? 0, (node, value) => { transformOf(node).width = value; });
defineProperty('height', (node) => node.getComponent(UITransform)?.height ?? 0, (node, value) => { transformOf(node).height = value; });
defineProperty('anchorX', (node) => node.getComponent(UITransform)?.anchorX ?? 0.5, (node, value) => { transformOf(node).anchorX = value; });
defineProperty('anchorY', (node) => node.getComponent(UITransform)?.anchorY ?? 0.5, (node, value) => { transformOf(node).anchorY = value; });
defineProperty('opacity', (node) => node.getComponent(UIOpacity)?.opacity ?? 255, (node, value) => {
    (node.getComponent(UIOpacity) || node.addComponent(UIOpacity)).opacity = value;
});
const colorsOfNodesWithoutRenderers = new WeakMap<Node, Color>();
defineProperty('color', (node) => (node.getComponent(UIRenderer)?.color ?? colorsOfNodesWithoutRenderers.get(node) ?? Color.WHITE).clone(), (node, value: Color) => {
    // 2.x node color tinted the node's renderer; alpha stays driven by opacity.
    const renderer = node.getComponent(UIRenderer);
    if (renderer) {
        const tint = new Color(value.r, value.g, value.b, renderer.color.a);
        if (renderer.color.equals(tint)) return;
        renderer.color = tint;
        // The 3.x renderer emits this event only in the editor.
        if (!EDITOR) node.emit(Node.EventType.COLOR_CHANGED, value);
    } else if (!(colorsOfNodesWithoutRenderers.get(node) ?? Color.WHITE).equals(value)) {
        colorsOfNodesWithoutRenderers.set(node, value.clone());
        node.emit(Node.EventType.COLOR_CHANGED, value);
    }
});
defineProperty('scaleX', (node) => node.scale.x, (node, value) => { node.setScale(value, node.scale.y, node.scale.z); });
defineProperty('scaleY', (node) => node.scale.y, (node, value) => { node.setScale(node.scale.x, value, node.scale.z); });
// Emulate 2.x zIndex ordering: siblings stay sorted by zIndex (arrival order for ties), also when
// a child is added later or the node gets its parent after the zIndex.
const zOf = (node: Node) => (node as any).__legacyZIndex ?? 0;
const sortByZIndex = (parent: Node) => {
    const children = parent.children;
    if (children.every((child, i) => i === 0 || zOf(children[i - 1]) <= zOf(child))) return;
    children.slice().sort((a, b) => zOf(a) - zOf(b)).forEach((child, index) => {
        if (children[index] !== child) child.setSiblingIndex(index);
    });
};
defineMethod('sortAllChildren', function () { sortByZIndex(this); });
// 2.x sorted once per frame after lateUpdate: a loop over `children` that sets zIndex saw a stable list.
const unsortedParents = new Set<Node>();
const sortLater = (parent: Node) => { unsortedParents.add(parent); };
const flushZOrder = () => {
    if (!unsortedParents.size) return;
    const parents = Array.from(unsortedParents);
    unsortedParents.clear();
    for (const parent of parents) if (parent.isValid) sortByZIndex(parent);
};
if (director && Director && typeof director.on === 'function') {
    director.on(Director.EVENT_AFTER_UPDATE, flushZOrder);
    director.on(Director.EVENT_BEFORE_DRAW, flushZOrder);
}
const keepZOrder = (node: Node) => {
    const parent: any = node.parent;
    if (!parent || !parent.isValid) return;
    if (!parent.__legacyZSorted) {
        parent.__legacyZSorted = true;
        parent.on(Node.EventType.CHILD_ADDED, () => sortLater(parent));
    }
    sortLater(parent);
};
defineProperty('zIndex', zOf, (node, value) => {
    const first = (node as any).__legacyZIndex === undefined;
    (node as any).__legacyZIndex = value;
    if (first) node.on(Node.EventType.PARENT_CHANGED, () => { if (zOf(node)) keepZOrder(node); });
    keepZOrder(node);
});

// The native 3.x method accepts only the child. Apply the legacy options after parenting,
// as in Creator 2.x, so explicit z-order uses the same deferred sibling sort as zIndex writes.
if (typeof Node?.prototype.addChild === 'function') {
    const addChild = Node.prototype.addChild as (this: Node, child: Node) => void;
    defineMethod('addChild', function (this: Node, child: Node, zIndex?: number, name?: string) {
        addChild.call(this, child);
        if (zIndex !== undefined) child.zIndex = zIndex;
        if (name !== undefined) child.name = name;
    }, true);
}

// Creator 1.x names of the same ordering (kept by early 2.x projects).
defineMethod('setLocalZOrder', function (value: number) { (this as any).zIndex = value; });
defineMethod('getLocalZOrder', function () { return (this as any).zIndex; });
defineMethod('setName', function (value: string) { this.name = value; });
defineMethod('getName', function () { return this.name; });
defineMethod('setTag', function (value: any) { (this as any).tag = value; });
defineMethod('getTag', function () { return (this as any).tag; });
defineMethod('getChildByTag', function (tag: any) { return this.children.find((c) => (c as any).tag === tag) || null; });
defineMethod('setOpacity', function (value: number) { (this as any).opacity = value; });
defineMethod('getOpacity', function () { return (this as any).opacity; });
defineMethod('setColor', function (value: Color) { (this as any).color = value; });
defineMethod('getColor', function () { return (this as any).color; });
defineMethod('getChildren', function () { return this.children; });
defineMethod('getChildrenCount', function () { return this.children.length; });
defineMethod('isRunning', function () { return this.activeInHierarchy; });
defineMethod('setGlobalZOrder', function (value: number) { (this as any).zIndex = value; });
defineMethod('getGlobalZOrder', function () { return (this as any).zIndex; });

defineMethod('getContentSize', function () { return this.getComponent(UITransform)?.contentSize.clone() ?? new Size(); });
defineMethod('setContentSize', function (size: Size | number, height?: number) {
    if (typeof size === 'number') {
        transformOf(this).setContentSize(size, height ?? 0);
    } else {
        transformOf(this).setContentSize(size);
    }
});
defineMethod('getAnchorPoint', function () { return this.getComponent(UITransform)?.anchorPoint.clone() ?? new Vec2(0.5, 0.5); }, true);
defineMethod('setAnchorPoint', function (point: Vec2 | number, y?: number) {
    if (typeof point === 'number') {
        transformOf(this).setAnchorPoint(point, y ?? 0);
    } else {
        transformOf(this).setAnchorPoint(point);
    }
}, true);
// Nodes without UITransform (the scene itself, plain containers) convert through their matrix; a
// component cannot be added to a scene.
defineMethod('convertToWorldSpaceAR', function (point: Vec2 | Vec3, out?: Vec3) {
    if (!this.getComponent(UITransform)) return Vec3.transformMat4(out || new Vec3(), toVec3(point), this.worldMatrix);
    return transformOf(this).convertToWorldSpaceAR(toVec3(point), out);
});
defineMethod('convertToNodeSpaceAR', function (point: Vec2 | Vec3, out?: Vec3) {
    if (!this.getComponent(UITransform)) return this.inverseTransformPoint(out || new Vec3(), toVec3(point));
    return transformOf(this).convertToNodeSpaceAR(toVec3(point), out);
});
// Without AR the node space starts at the bottom-left corner of the content size, not at the anchor.
const anchorOffset = (node: Node) => {
    const ui = node.getComponent(UITransform);
    return new Vec3(ui ? ui.anchorX * ui.width : 0, ui ? ui.anchorY * ui.height : 0, 0);
};
defineMethod('convertToWorldSpace', function (point: Vec2 | Vec3, out?: Vec3) {
    const local = toVec3(point).clone().subtract(anchorOffset(this));
    return Vec3.transformMat4(out || new Vec3(), local, this.worldMatrix);
});
defineMethod('convertToNodeSpace', function (point: Vec2 | Vec3, out?: Vec3) {
    return this.inverseTransformPoint(out || new Vec3(), toVec3(point).clone()).add(anchorOffset(this));
});
defineMethod('getBoundingBox', function () { return transformOf(this).getBoundingBox(); });
defineMethod('getBoundingBoxToWorld', function () { return transformOf(this).getBoundingBoxToWorld(); });
// Older 2.x / cocos2d-js accessors still present in 2.x games.
// 2.x node.convertTouchToNodeSpace[AR](touch): the touch location (UI / design coordinates,
// world space of the screen-aligned Canvas) in the node's space.
defineMethod('convertTouchToNodeSpaceAR', function (touch: any) {
    const p = touch && (touch.getUILocation ? touch.getUILocation() : touch.getLocation());
    return transformOf(this).convertToNodeSpaceAR(new Vec3(p.x, p.y, 0));
});
defineMethod('convertTouchToNodeSpace', function (touch: any) {
    const p = touch && (touch.getUILocation ? touch.getUILocation() : touch.getLocation());
    const t = transformOf(this);
    const local = t.convertToNodeSpaceAR(new Vec3(p.x, p.y, 0));
    return new Vec3(local.x + t.width * t.anchorX, local.y + t.height * t.anchorY, 0);
});
defineMethod('getPositionX', function () { return this.position.x; });
defineMethod('getPositionY', function () { return this.position.y; });
defineMethod('setPositionX', function (x: number) { this.setPosition(x, this.position.y, this.position.z); });
defineMethod('setPositionY', function (y: number) { this.setPosition(this.position.x, y, this.position.z); });
defineMethod('getScaleX', function () { return this.scale.x; });
defineMethod('getScaleY', function () { return this.scale.y; });
defineMethod('setScaleX', function (x: number) { this.setScale(x, this.scale.y, this.scale.z); });
defineMethod('setScaleY', function (y: number) { this.setScale(this.scale.x, y, this.scale.z); });

/** 2.x `cc.Camera.cameras`: the enabled cameras in the running scene. */
export function legacyCameras (): Camera[] {
    if (!Camera) return [];
    return director.getScene()?.getComponentsInChildren(Camera).filter((camera) => camera.enabledInHierarchy) ?? [];
}

/** Creator 2.x used the enabled camera with the lowest depth as Camera.main. */
export function legacyMainCamera (): Camera | null {
    return legacyCameras().reduce<Camera | null>((main, camera) => !main || camera.priority < main.priority ? camera : main, null);
}

/** 2.x selected the first enabled camera that included the node's group. */
export function legacyFindCamera (node: Node): Camera | null {
    return legacyCameras().find((camera) => (camera.visibility & node.layer) !== 0) ?? null;
}

// Creator 2.x composited transparent clear RGB over a browser video behind the canvas.
if (VideoPlayer && sys.isBrowser && typeof document !== 'undefined') {
    const proto = VideoPlayer.prototype;
    const { update, onDisable, onDestroy } = proto;
    const filters = new WeakMap<VideoPlayer, { video: HTMLVideoElement; svg: SVGSVGElement; filter: string; background: string }>();
    let nextFilter = 0;

    const removeFilter = (player: VideoPlayer) => {
        const state = filters.get(player);
        if (!state) return;
        if (state.video.style.filter === state.filter) {
            state.video.style.filter = '';
            state.video.style.backgroundColor = state.background;
        }
        state.svg.remove();
        filters.delete(player);
    };

    proto.update = function (this: VideoPlayer, dt: number) {
        update.call(this, dt);
        const video = this.stayOnBottom && macro.ENABLE_TRANSPARENT_CANVAS ? this.nativeVideo : null;
        const state = filters.get(this);
        if (state && state.video === video) return;
        if (state) removeFilter(this);
        if (!video || !document.body || video.style.filter || getComputedStyle(video).filter !== 'none') return;
        const renderCamera = director.root?.batcher2D.getFirstRenderCamera(this.node);
        const color = legacyCameras().find((camera) => camera.camera === renderCamera)?.clearColor;
        if (!color || color.a !== 0 || !(color.r || color.g || color.b)) return;

        const ns = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(ns, 'svg');
        const filter = document.createElementNS(ns, 'filter');
        filter.id = `cocos-legacy-video-clear-${++nextFilter}`;
        filter.setAttribute('color-interpolation-filters', 'sRGB');
        const transfer = document.createElementNS(ns, 'feComponentTransfer');
        for (const channel of ['r', 'g', 'b'] as const) {
            const curve = document.createElementNS(ns, `feFunc${channel.toUpperCase()}`);
            curve.setAttribute('type', 'linear');
            curve.setAttribute('intercept', String(color[channel] / 255));
            transfer.appendChild(curve);
        }
        filter.appendChild(transfer);
        svg.appendChild(filter);
        svg.style.cssText = 'position:absolute;width:0;height:0;pointer-events:none';
        document.body.appendChild(svg);
        const background = video.style.backgroundColor;
        video.style.backgroundColor = getComputedStyle(document.body).backgroundColor;
        video.style.filter = `url(#${filter.id})`;
        filters.set(this, { video, svg, filter: video.style.filter, background });
    };
    proto.onDisable = function (this: VideoPlayer) { removeFilter(this); onDisable.call(this); };
    proto.onDestroy = function (this: VideoPlayer) { removeFilter(this); onDestroy.call(this); };
}

const pendingCaptureFrames = new WeakMap<Camera, Promise<boolean>>();

/** Creator 3.x produces the camera's render texture during the Director's frame. */
export function legacyCaptureAfterDraw (camera: Camera): Promise<boolean> {
    const pending = pendingCaptureFrames.get(camera);
    if (pending) return pending;
    const texture = camera.targetTexture;
    if (!isValid(camera, true) || !isValid(texture, true) || !camera.node.activeInHierarchy) return Promise.resolve(false);
    const enabled = camera.enabled;
    camera.enabled = true;
    const capture = new Promise<boolean>((resolve) => {
        director.once(Director.EVENT_AFTER_DRAW, () => {
            pendingCaptureFrames.delete(camera);
            const valid = isValid(camera, true) && isValid(texture, true) && camera.targetTexture === texture;
            if (isValid(camera, true) && camera.enabled) camera.enabled = enabled;
            resolve(valid);
        });
    });
    pendingCaptureFrames.set(camera, capture);
    return capture;
}

type SkeletalDisplay = sp.Skeleton | dragonBones.ArmatureDisplay;
type BoneSocket = SkeletalDisplay['sockets'][number];
type AttachedBone = { node: Node; matrix: Mat4; socket: BoneSocket | null; parent: AttachedBone | undefined };
const ATTACHMENT_ROOT = 'ATTACHED_NODE_TREE';
const ATTACHMENT_PREFIX = 'ATTACHED_NODE:';

// Native sockets report skeleton-relative matrices. Keep the legacy node tree so that direct
// child lookups and destroying an attached parent still work, converting each pose to parent space.
class LegacyBoneAttachments {
    private root: Node | null = null;
    private readonly bones = new Map<string, AttachedBone>();
    private readonly inverseParent = new Mat4();
    private readonly local = new Mat4();

    constructor (private readonly display: SkeletalDisplay) {
        this.root = display.node.getChildByName(ATTACHMENT_ROOT);
        if (!this.root) return;
        const paths = display.querySockets();
        const converted = new Map(display.sockets.filter(({ path, target }) =>
            target?.name === ATTACHMENT_PREFIX + path.slice(path.lastIndexOf('/') + 1)).map((socket) => [socket.path, socket]));
        const authored = paths.filter((path) => converted.has(path) || path.split('/').reduce<Node | null>((parent, name) =>
            parent?.getChildByName(ATTACHMENT_PREFIX + name) ?? null, this.root));
        this.generate(authored, new Set(paths), converted);
    }

    private withSockets (added: BoneSocket[], removed: Set<BoneSocket>) {
        const sockets = [...this.display.sockets.filter((socket) => !removed.has(socket)), ...added];
        if (sp?.Skeleton && this.display instanceof sp.Skeleton) {
            this.display.sockets = sockets as sp.Skeleton['sockets'];
        } else {
            this.display.sockets = sockets as dragonBones.ArmatureDisplay['sockets'];
        }
    }

    private prune (matches: (path: string, bone: AttachedBone) => boolean) {
        const removed = new Set<BoneSocket>();
        for (const [path, bone] of this.bones) {
            if (!matches(path, bone)) continue;
            this.bones.delete(path);
            if (isValid(bone.node, true)) {
                bone.node.removeFromParent();
                bone.node.destroy();
            }
            if (bone.socket) {
                bone.socket.target?.destroy();
                removed.add(bone.socket);
            }
        }
        if (removed.size && isValid(this.display, true)) this.withSockets([], removed);
        if (!this.bones.size) director.off(Director.EVENT_BEFORE_DRAW, this.sync, this);
    }

    private sync () {
        if (!isValid(this.display, true)) {
            this.destroyAllAttachedNodes();
            return;
        }
        this.prune((_path, bone) => !isValid(bone.node, true));
        for (const [path, bone] of this.bones) {
            const target = bone.socket?.target;
            if (target) Mat4.fromRTS(bone.matrix, target.rotation, target.position, target.scale);
            else this.readRootBone(path, bone.matrix);
            if (!bone.parent) bone.node.matrix = bone.matrix;
            else {
                Mat4.invert(this.inverseParent, bone.parent.matrix);
                bone.node.matrix = Mat4.multiply(this.local, this.inverseParent, bone.matrix);
            }
        }
    }

    private readRootBone (name: string, matrix: Mat4) {
        // The 3.8.8 socket setters skip index zero. Read root bones from the live pose.
        if (sp?.Skeleton && this.display instanceof sp.Skeleton) {
            const pose = this.display.findBone(name);
            if (!pose) return;
            Object.assign(matrix, { m00: pose.a, m01: pose.c, m04: pose.b, m05: pose.d, m12: pose.worldX, m13: pose.worldY });
        } else {
            const pose = (this.display as dragonBones.ArmatureDisplay).armature()?.getBone(name)?.globalTransformMatrix;
            if (!pose) return;
            Object.assign(matrix, { m00: pose.a, m01: pose.b, m04: -pose.c, m05: -pose.d, m12: pose.tx, m13: pose.ty });
        }
    }

    private generate (requested: string[], available: Set<string>, converted = new Map<string, BoneSocket>()) {
        if (!available.size) return;
        this.prune((_path, bone) => !isValid(bone.node, true));
        if (!isValid(this.root, true)) {
            this.root = new Node(ATTACHMENT_ROOT);
            this.root.layer = this.display.node.layer;
            this.display.node.addChild(this.root);
        }
        const added: BoneSocket[] = [];
        const replaced = new Set<BoneSocket>();
        const add = (path: string): AttachedBone => {
            const previous = this.bones.get(path);
            if (previous) return previous;
            const divider = path.lastIndexOf('/');
            const parentPath = path.slice(0, divider);
            const parent = divider >= 0 && available.has(parentPath) ? add(parentPath) : undefined;
            const parentNode = parent?.node ?? this.root!;
            const name = ATTACHMENT_PREFIX + path.slice(divider + 1);
            const nativeSocket = converted.get(path);
            const existing = nativeSocket?.target ?? parentNode.getChildByName(name);
            const node = isValid(existing, true) ? existing! : new Node(name);
            if (!node.parent) node.layer = this.display.node.layer;
            if (node.parent !== parentNode) node.setParent(parentNode);
            if (nativeSocket) replaced.add(nativeSocket);
            const matrix = new Mat4();
            let socket: BoneSocket | null = null;
            if (parent) {
                const target = new Node(`Socket: ${path}`);
                this.display.node.addChild(target);
                socket = sp?.Skeleton && this.display instanceof sp.Skeleton
                    ? new sp.Skeleton.SpineSocket(path, target)
                    : new dragonBones.DragonBoneSocket(path, target);
                added.push(socket);
            }
            const bone = { node, matrix, socket, parent };
            this.bones.set(path, bone);
            return bone;
        };
        const startSync = !this.bones.size;
        requested.forEach(add);
        if (added.length || replaced.size) this.withSockets(added, replaced);
        if (startSync && this.bones.size) director.on(Director.EVENT_BEFORE_DRAW, this.sync, this);
    }

    getAttachedNodes (name: string): Node[] {
        const nodes = [];
        for (const bone of this.bones.values()) {
            if (isValid(bone.node, true) && bone.node.name === ATTACHMENT_PREFIX + name) nodes.push(bone.node);
        }
        return nodes;
    }

    generateAttachedNodes (name: string): Node[] {
        const paths = this.display.querySockets();
        this.generate(paths.filter((path) => path === name || path.endsWith(`/${name}`)), new Set(paths));
        return this.getAttachedNodes(name);
    }

    generateAllAttachedNodes (): Node | null {
        const paths = this.display.querySockets();
        this.generate(paths, new Set(paths));
        return this.root;
    }

    destroyAttachedNodes (name: string) {
        const roots = Array.from(this.bones.keys()).filter((path) => path === name || path.endsWith(`/${name}`));
        this.prune((path) => roots.some((root) => path === root || path.startsWith(`${root}/`)));
    }

    destroyAllAttachedNodes () {
        this.prune(() => true);
        this.root?.destroy();
        this.root = null;
    }

    getAttachedRootNode (): Node | null { return this.root; }
}

const boneAttachments = new WeakMap<SkeletalDisplay, LegacyBoneAttachments>();

export function legacyBoneAttachments (display: SkeletalDisplay): LegacyBoneAttachments {
    let attachments = boneAttachments.get(display);
    if (!attachments) {
        attachments = new LegacyBoneAttachments(display);
        boneAttachments.set(display, attachments);
    }
    return attachments;
}

function associateLegacyBoneAttachments () {
    const scene = director.getScene();
    if (!scene) return;
    const displays = [
        ...(sp?.Skeleton ? scene.getComponentsInChildren(sp.Skeleton) : []),
        ...(dragonBones?.ArmatureDisplay ? scene.getComponentsInChildren(dragonBones.ArmatureDisplay) : []),
    ];
    for (const display of displays) {
        if (display.node.getChildByName(ATTACHMENT_ROOT)) legacyBoneAttachments(display);
    }
}

export function registerLegacyBoneAttachments () {
    if (!director.hasEventListener(Director.EVENT_AFTER_SCENE_LAUNCH, associateLegacyBoneAttachments)) {
        director.on(Director.EVENT_AFTER_SCENE_LAUNCH, associateLegacyBoneAttachments);
    }
}

/** 2.x `cc.Canvas.instance`: the Canvas of the running scene. */
export function legacyCanvas(): Canvas {
    const scene = director.getScene();
    const canvas = scene?.getComponentInChildren(Canvas) ?? find('Canvas')?.getComponent(Canvas);
    return canvas as Canvas;
}

// Creator 3.x only accepts direct scene children as persistent roots. Legacy
// projects often put their audio/service node below Canvas, so reparent that
// service node while preserving its world transform before making it persist.
const legacyDirector = director as typeof director & { __legacyPersistRootPatched?: boolean };
if (!legacyDirector.__legacyPersistRootPatched) {
    const addPersistRootNode = director.addPersistRootNode.bind(director);
    director.addPersistRootNode = ((node: Node) => {
        if (!node?.isValid || director.isPersistRootNode(node)) {
            return;
        }
        const scene = director.getScene();
        if (scene && node.parent !== scene) {
            node.setParent(scene, true);
        }
        // The parent follows the active scene. A serialized scene target would be destroyed.
        const widget = Widget && node.getComponent(Widget);
        if (scene && widget?.target === scene) widget.target = null;
        // 2.x rendered UI anywhere in the scene; 3.x only renders UI below a Canvas /
        // RenderRoot2D. A persistent UI node at the scene root keeps rendering through its own root.
        if (node.getComponent(UITransform) && !node.getComponent(RenderRoot2D)) {
            node.addComponent(RenderRoot2D);
        }
        addPersistRootNode(node);
    }) as typeof director.addPersistRootNode;
    legacyDirector.__legacyPersistRootPatched = true;
}

// ---------------------------------------------------------------------------
// 2.x math / component APIs (names that do not exist in 3.x, with 2.x semantics)
// ---------------------------------------------------------------------------

// Classes of engine modules the project disabled (skeletal animation, physics, audio...) are
// undefined in builds: every patch skips them instead of failing the whole shim.
function defineOn(proto: any, name: string, value: any) {
    if (proto && !(name in proto)) {
        Object.defineProperty(proto, name, { configurable: true, enumerable: false, writable: true, value });
    }
}

function defineAccessor(proto: any, name: string, get: (self: any) => any, set?: (self: any, value: any) => void) {
    if (proto && !(name in proto)) {
        Object.defineProperty(proto, name, {
            configurable: true,
            enumerable: false,
            get() { return get(this); },
            set(value: any) { if (set) set(this, value); },
        });
    }
}

for (const VecClass of [Vec2, Vec3] as any[]) {
    const proto = VecClass.prototype;
    const make = (self: any, out?: any) => (out ? out.set(self) : self.clone());
    defineOn(proto, 'sub', function (this: any, v: any, out?: any) { return make(this, out).subtract(v); });
    defineOn(proto, 'mul', function (this: any, n: number, out?: any) { return make(this, out).multiplyScalar(n); });
    defineOn(proto, 'div', function (this: any, n: number, out?: any) { return make(this, out).multiplyScalar(1 / n); });
    defineOn(proto, 'scale', function (this: any, v: any, out?: any) { return make(this, out).multiply(v); });
    defineOn(proto, 'neg', function (this: any, out?: any) { return make(this, out).negative(); });
    defineOn(proto, 'mag', function (this: any) { return this.length(); });
    defineOn(proto, 'magSqr', function (this: any) { return this.lengthSqr(); });
    defineOn(proto, 'len', function (this: any) { return this.length(); });
    defineOn(proto, 'addSelf', function (this: any, v: any) { return this.add(v); });
    defineOn(proto, 'subSelf', function (this: any, v: any) { return this.subtract(v); });
    defineOn(proto, 'mulSelf', function (this: any, n: number) { return this.multiplyScalar(n); });
    defineOn(proto, 'divSelf', function (this: any, n: number) { return this.multiplyScalar(1 / n); });
    defineOn(proto, 'scaleSelf', function (this: any, v: any) { return this.multiply(v); });
    defineOn(proto, 'negSelf', function (this: any) { return this.negative(); });
    defineOn(proto, 'normalizeSelf', function (this: any) { return this.normalize(); });
    defineOn(proto, 'rotateSelf', function (this: any, radians: number) { return this.rotate(radians); });
}

for (const [channel, getter, setter] of [['r', 'getR', 'setR'], ['g', 'getG', 'setG'], ['b', 'getB', 'setB'], ['a', 'getA', 'setA']]) {
    defineOn(Color.prototype, getter, function (this: any) { return this[channel]; });
    defineOn(Color.prototype, setter, function (this: any, value: number) { this[channel] = value; return this; });
}

defineAccessor(Node.prototype, 'childrenCount', (node: Node) => node.children.length);
defineAccessor(Node.prototype, 'scaleZ', (node: Node) => node.scale.z, (node: Node, value: number) => node.setScale(node.scale.x, node.scale.y, value));
defineOn(Node.prototype, 'stopAllActions', function (this: Node) { Tween.stopAllByTarget(this); });

// Preserve the 2.x explicit cleanup argument while keeping Creator 3's no-argument calls intact.
(() => {
    const proto = Node.prototype;
    const { removeChild, removeFromParent, removeAllChildren } = proto;
    if (!removeChild || !removeFromParent || !removeAllChildren) return;
    const stopActions = (node: Node) => {
        node.stopAllActions();
        node.children.forEach(stopActions);
    };
    proto.removeChild = function (this: Node, child: Node, cleanup?: boolean) {
        if (cleanup && child?.parent === this) stopActions(child);
        removeChild.call(this, child);
    };
    proto.removeFromParent = function (this: Node, cleanup?: boolean) {
        if (cleanup && this.parent) stopActions(this);
        removeFromParent.call(this);
    };
    proto.removeAllChildren = function (this: Node, cleanup?: boolean) {
        if (!cleanup) return removeAllChildren.call(this);
        for (const child of this.children.slice().reverse()) this.removeChild(child, true);
    };
})();

// 2.x cameras drew into a RenderTexture with any clearFlags (0 = keep the previous content).
// The 3.8 builtin pipeline cannot record a camera into a render texture that it does not
// clear completely: every frame logs "Command 'draw' must be recorded inside a render pass"
// and nothing is drawn (the Maze blur chain). Cameras given a target texture clear all.
(() => {
    const desc = Object.getOwnPropertyDescriptor(Camera.prototype, 'targetTexture');
    if (!desc || !desc.set || (Camera.prototype as any).__legacyTargetClearPatched) return;
    Object.defineProperty(Camera.prototype, 'targetTexture', {
        configurable: true,
        get: desc.get,
        set(this: Camera, value: any) {
            desc.set!.call(this, value);
            const ALL = gfx.ClearFlagBit.COLOR | gfx.ClearFlagBit.DEPTH_STENCIL;
            if (value && (this.clearFlags & ALL) !== ALL) this.clearFlags = ALL;
        },
    });
    (Camera.prototype as any).__legacyTargetClearPatched = true;
})();
defineAccessor(Camera.prototype, 'orthoSize', (camera: Camera) => camera.orthoHeight, (camera: Camera, value: number) => { camera.orthoHeight = value; });
defineAccessor(Camera.prototype, 'backgroundColor', (camera: Camera) => camera.clearColor, (camera: Camera, value: Color) => { camera.clearColor = value; });
// 2.x screen points were design-resolution (UI) coordinates, i.e. what 3.x
// getUILocation() returns; 3.x screenToWorld/worldToScreen use screen pixels.
defineOn(Camera.prototype, 'getScreenToWorldPoint', function (this: Camera, screen: Vec2 | Vec3, out?: Vec3) {
    const vp = view.getViewportRect();
    const x = screen.x * view.getScaleX() + vp.x;
    const y = screen.y * view.getScaleY() + vp.y;
    return this.screenToWorld(new Vec3(x, y, (screen as Vec3).z || 0), out || new Vec3());
});
defineOn(Camera.prototype, 'getRay', function (this: Camera, screen: Vec2) {
    const viewport = view.getViewportRect();
    return this.screenPointToRay(screen.x * view.getScaleX() + viewport.x, screen.y * view.getScaleY() + viewport.y);
});

/** Creator 2.x picked nodes by render bounds, including nodes without a physics collider. */
export function legacyRaycast (
    root: Node | null,
    ray: geometry.Ray,
    handler?: (localRay: geometry.Ray, node: Node, distance: number) => number,
    filter?: (node: Node) => boolean,
): { node: Node; distance: number }[] {
    const hits: { node: Node; distance: number }[] = [];
    const inverse = new Mat4();
    const localRay = new geometry.Ray();
    const bounds = new geometry.AABB();
    const min = new Vec3();
    const max = new Vec3();
    const offset = new Vec3();
    const visit = (node: Node) => {
        for (let i = node.children.length - 1; i >= 0; --i) visit(node.children[i]);
        if (filter && !filter(node)) return;

        const mesh = MeshRenderer && node.getComponent(MeshRenderer)?.mesh;
        if (mesh?.minPosition && mesh.maxPosition) {
            geometry.AABB.fromPoints(bounds, mesh.minPosition, mesh.maxPosition);
        } else {
            const ui = node.getComponent(UITransform);
            if (!ui?.width || !ui.height) return;
            min.set(-ui.width * ui.anchorX, -ui.height * ui.anchorY, node.position.z);
            max.set(min.x + ui.width, min.y + ui.height, node.position.z);
            geometry.AABB.fromPoints(bounds, min, max);
        }

        Mat4.invert(inverse, node.worldMatrix);
        Vec3.transformMat4(localRay.o, ray.o, inverse);
        Vec3.transformMat4Normal(localRay.d, ray.d, inverse).normalize();
        let distance = geometry.intersect.rayAABB(localRay, bounds);
        if (distance <= 0 || !Number.isFinite(distance)) return;
        if (handler) distance = handler(localRay, node, distance);
        if (distance <= 0 || !Number.isFinite(distance)) return;
        Vec3.multiplyScalar(offset, localRay.d, distance);
        Vec3.transformMat4Normal(offset, offset, node.worldMatrix);
        hits.push({ node, distance: offset.length() });
    };
    const sceneRoot = root ?? director.getScene();
    if (sceneRoot) visit(sceneRoot);
    return hits.sort((a, b) => a.distance - b.distance);
}
// The engine's touch test (UITransform.hitTest) asks a camera for screenToWorld(v, v). A perspective camera
// writes the far-plane point into v before it reads the depth, so the result is far away from the node:
// touch nodes only a 3D camera sees (2.x: a node left in the group "default") never got a touch.
(() => {
    const proto = (renderScene as any)?.scene?.Camera?.prototype;
    if (!proto || !proto.screenToWorld || proto.__legacyAliasPatched) return;
    const screenToWorld = proto.screenToWorld;
    const screen = new Vec3();
    proto.screenToWorld = function (this: any, out: Vec3, pos: Vec3) {
        if (out === pos) { screen.x = pos.x; screen.y = pos.y; screen.z = pos.z; pos = screen; }
        return screenToWorld.call(this, out, pos);
    };
    proto.__legacyAliasPatched = true;
})();
defineOn(Camera.prototype, 'getWorldToScreenPoint', function (this: Camera, world: Vec3, out?: Vec3) {
    const result = this.worldToScreen(world, out || new Vec3());
    const vp = view.getViewportRect();
    result.x = (result.x - vp.x) / view.getScaleX();
    result.y = (result.y - vp.y) / view.getScaleY();
    return result;
});

(() => {
    const proto = Animation && (Animation.prototype as any);
    if (!proto) return;
    if (!proto.__legacyPlayPatched) {
        // 2.x created the clip states on first use, so play()/getAnimationState() worked on a
        // component whose node had never been active; 3.x creates them in onLoad (getState is
        // null, and onLoad would recreate them). Create them early and let onLoad keep them.
        const onLoad = proto.onLoad;
        proto.onLoad = function (this: any) {
            if (this.__legacyEarlyStates) {
                this.__legacyEarlyStates = false;
                return;
            }
            return onLoad.call(this);
        };
        const ensureStates = (anim: any) => {
            if (!anim._isOnLoadCalled && !anim.__legacyEarlyStates) {
                onLoad.call(anim);
                anim.__legacyEarlyStates = true;
            }
        };
        const getState = proto.getState;
        proto.getState = function (this: Animation, name: string) {
            ensureStates(this);
            return getState.call(this, name);
        };
        const play = proto.play;
        proto.play = function (this: Animation, name?: string, startTime?: number) {
            ensureStates(this);
            play.call(this, name, startTime);
            const clipName = name || this.defaultClip?.name;
            (this as any).__legacyCurrentClip = clipName ? this.clips.find((clip) => clip?.name === clipName) || null : null;
            return clipName ? this.getState(clipName) : null;
        };
        proto.__legacyPlayPatched = true;
    }
    defineOn(proto, 'getClips', function (this: Animation) { return this.clips; });
    defineOn(proto, 'getAnimationState', function (this: Animation, name: string) { return this.getState(name); });
    defineOn(proto, 'setCurrentTime', function (this: Animation, time: number, name?: string) {
        // 2.x: a named state is moved and sampled; without a name only the states that are
        // playing (the animator's active list). Sampling every clip applied frame 0 of an
        // idle clip (the Maze timer jumped to its 3x pulse scale).
        const states = name ? [this.getState(name)] : this.clips.map((clip) => clip && this.getState(clip.name)).filter((state) => state && state.isPlaying);
        states.forEach((state) => { state?.setTime(time); state?.sample(); });
    });
    defineAccessor(proto, 'currentClip', (anim: any) => anim.__legacyCurrentClip ?? anim.defaultClip ?? null);
})();

// 2.x put up to 65535 vertices of one sprite in its mesh buffer; a 3.x buffer holds 4096 (BATCHER2D_MEM_INCREMENT)
// and a larger tiled sprite (a whole road) is not drawn at all, error 9004. Give such a sprite a buffer of its size.
(() => {
    const Batcher2D = (cclegacy as any).internal?.Batcher2D;
    const batcher = Batcher2D && Batcher2D.prototype;
    if (!batcher || typeof batcher.switchBufferAccessor !== 'function' || batcher.__legacyLargeChunksPatched) return;
    const MAX_VERTICES = 65535;
    const patchAccessor = (proto: any) => {
        if (!proto || typeof proto.allocateChunk !== 'function' || proto.__legacyLargeChunksPatched) return;
        const allocateChunk = proto.allocateChunk;
        proto.allocateChunk = function (this: any, vertexCount: number, indexCount: number) {
            const { _vCount: vertices, _iCount: indices } = this;
            if (vertexCount > MAX_VERTICES || (vertexCount <= vertices && indexCount <= indices)) return allocateChunk.call(this, vertexCount, indexCount);
            this._vCount = Math.max(vertices, vertexCount);
            this._iCount = Math.max(indices, indexCount);
            try { return allocateChunk.call(this, vertexCount, indexCount); } finally { this._vCount = vertices; this._iCount = indices; }
        };
        proto.__legacyLargeChunksPatched = true;
    };
    const switchBufferAccessor = batcher.switchBufferAccessor;
    batcher.switchBufferAccessor = function (this: any, ...args: any[]) {
        const accessor = switchBufferAccessor.apply(this, args);
        if (accessor) patchAccessor(Object.getPrototypeOf(accessor));
        return accessor;
    };
    batcher.__legacyLargeChunksPatched = true;
})();

// 2.x animation.playAdditive(name) played a clip on top of the running ones; play() ends them all.
(() => {
    const proto = Animation && (Animation.prototype as any);
    if (!proto || typeof proto.playAdditive === 'function') return;
    const forEach = (anim: any, run: (state: any) => void) => (anim.__legacyAdditive || []).forEach(run);
    const clear = (anim: any) => { forEach(anim, (state) => state.stop()); anim.__legacyAdditive = undefined; };
    defineOn(proto, 'playAdditive', function (this: any, name?: string, startTime?: number) {
        const clipName = name || this.defaultClip?.name;
        const state = clipName ? this.getState(clipName) : null;
        if (!state) return null;
        if (state.isPlaying && state.isPaused) { state.resume(); return state; }
        if (state.isPlaying) state.stop();
        state.weight = 1;
        state.play();
        if (typeof startTime === 'number') state.setTime(startTime);
        (this.__legacyAdditive ||= new Set()).add(state);
        if (!this.enabledInHierarchy) state.pause();
        return state;
    });
    const before = (method: string, run: (anim: any) => void) => {
        const original = proto[method];
        if (typeof original === 'function') proto[method] = function (this: any, ...args: any[]) { if (this.__legacyAdditive) run(this); return original.apply(this, args); };
    };
    before('play', clear);
    before('stop', clear);
    before('onDestroy', clear);
    before('onDisable', (anim) => forEach(anim, (state) => state.pause()));
    before('onEnable', (anim) => forEach(anim, (state) => { if (state.isPaused) state.resume(); }));
})();

// 2.x check()/uncheck() did not emit toggle events.
defineOn(Toggle?.prototype, 'check', function (this: Toggle) { this.setIsCheckedWithoutNotify(true); });
defineOn(Toggle?.prototype, 'uncheck', function (this: Toggle) { this.setIsCheckedWithoutNotify(false); });
defineAccessor(SkinnedMeshRenderer?.prototype, 'rootBone', (r: SkinnedMeshRenderer) => r.skinningRoot, (r: SkinnedMeshRenderer, v: Node) => { r.skinningRoot = v; });
defineOn(UIRenderer.prototype, 'getMaterials', function (this: UIRenderer) { return this.sharedMaterials; });
// 2.x physics managers had `enabled`; 3.x systems have `enable` (2D: getPhysicsManager().enabled).
defineAccessor(PhysicsSystem2D?.prototype, 'enabled', (p: any) => p.enable, (p: any, v: boolean) => { p.enable = v; });
defineAccessor(PhysicsSystem?.prototype, 'enabled', (p: PhysicsSystem) => p.enable, (p: PhysicsSystem, v: boolean) => { p.enable = v; });
// Both 2.x physics managers were off until the game set `enabled`; the 3.x systems start enabled, so the bodies
// of a game that never did so fell away. The collision managers have their own switch.
(() => {
    for (const System of [PhysicsSystem2D, PhysicsSystem] as any[]) {
        if (!System) continue;
        const off = () => { if (System.instance) System.instance.enable = false; };
        if (director?.getSystem?.(System.ID)) off(); else director?.once?.(Director.EVENT_INIT, off);
    }
})();

// The builtin 3D physics (triggers only) of 2.x tested the colliders once in every frame. 3.x saves up the frame
// times instead: a frame a little shorter than 1/60 s is skipped, the next test then sees two frames of movement
// at once and two colliders of a fast node report the same coin.
(() => {
    const proto: any = PhysicsSystem && PhysicsSystem.prototype;
    if (!proto || typeof proto.postUpdate !== 'function' || proto.__legacyFrameStep) return;
    const postUpdate = proto.postUpdate;
    proto.postUpdate = function (this: any, dt: number) {
        if ((PhysicsSystem as any).PHYSICS_BUILTIN !== true) return postUpdate.call(this, dt);
        this._accumulator = 0;
        return postUpdate.call(this, this._fixedTimeStep);
    };
    proto.__legacyFrameStep = true;
})();

// 2.x node.position / scale / eulerAngles returned a copy and vector.add(b) a new vector; 3.x returns
// the node's own vector and add() changes it. The upgrader rewrites typed code; behind an `any`
// (`other.node.position.add(v)`) the node moved instead. The vectors nodes hand out compute on a copy.
(() => {
    const proto = Node && (Node.prototype as any);
    if (!proto || proto.__legacyLiveVectors) return;
    const base: any = Vec3.prototype;
    const live = Object.create(base);
    const define = (name: string, value: any) => Object.defineProperty(live, name, { configurable: true, writable: true, value });
    define('__legacyLive', true);
    const arity: Record<string, number> = { add: 1, subtract: 1, multiply: 1, multiplyScalar: 1, divide: 1, lerp: 2, cross: 1, normalize: 0, negative: 0, transformMat4: 1, clampf: 2, add3f: 3, subtract3f: 3, multiply3f: 3, divide3f: 3 };
    for (const name of Object.keys(arity)) {
        if (typeof base[name] !== 'function') continue;
        define(name, function (this: any, ...args: any[]) {
            const result = base[name].apply(this.clone(), args.slice(0, arity[name]));
            const out = args[arity[name]]; // 2.x add(b, out)
            return out && typeof out === 'object' ? out.set(result) : result;
        });
    }
    for (const name of ['addSelf', 'subSelf', 'mulSelf', 'divSelf', 'negSelf', 'normalizeSelf', 'scaleSelf']) {
        if (typeof base[name] === 'function') define(name, function (this: any, ...args: any[]) { return base[name].apply(this.clone(), args); });
    }
    const copyClass = (prototype: any): any => {
        const Copy: any = function (this: any, x: number, y: number, z: number) { this.x = x; this.y = y; this.z = z; };
        Copy.prototype = prototype;
        return Copy;
    };
    // 2.x node.scale was a number: arithmetic on it reads scaleX (see the scale accessor below).
    const liveScale = Object.create(live);
    Object.defineProperty(liveScale, Symbol.toPrimitive, { configurable: true, value (this: any, hint: string) { return hint === 'string' ? this.toString() : this.x; } });
    const copies: Record<string, any> = { position: copyClass(live), scale: copyClass(liveScale) };
    for (const name of ['position', 'worldPosition', 'scale', 'worldScale', 'eulerAngles']) {
        const desc = Object.getOwnPropertyDescriptor(proto, name);
        if (!desc || !desc.get) continue;
        const get = desc.get;
        Object.defineProperty(proto, name, { ...desc, get (this: any) {
            const value = get.call(this);
            // `this.start = node.position` kept the start value in 2.x: hand out a copy, not the node's vector.
            const Copy = copies[name];
            if (Copy && value) return new Copy(value.x, value.y, value.z);
            if (value && !value.__legacyLive && value instanceof Vec3) Object.setPrototypeOf(value, live);
            return value;
        } });
    }
    proto.__legacyLiveVectors = true;
})();

// A 2D camera the converter put in front of the UI (z 1000) keeps its z when a script copies a 2D
// position to it (`camera.position = target.position`).
(() => {
    const proto = Camera && (Camera.prototype as any);
    if (!proto || proto.__legacyZPatched) return;
    const onEnable = proto.onEnable;
    proto.onEnable = function (this: any, ...args: any[]) {
        const z = this.node.position.z;
        if (this.projection === Camera.ProjectionType.ORTHO && z > 0) this.node.__legacyCameraZ = z;
        return onEnable && onEnable.apply(this, args);
    };
    proto.__legacyZPatched = true;
})();

// 2.x accepted Vec2 positions (z kept) and scalar scales; 3.x copies `.z` blindly (NaN)
// and expects Vec3. Wrap the setters so legacy call sites keep their 2.x meaning.
(() => {
    const proto = Node && (Node.prototype as any);
    if (!proto) return;
    if (!proto.__legacyTransformPatched) {
        const positionDesc = Object.getOwnPropertyDescriptor(proto, 'position');
        if (positionDesc && positionDesc.set) {
            Object.defineProperty(proto, 'position', {
                configurable: true,
                enumerable: positionDesc.enumerable,
                get: positionDesc.get,
                set(this: Node, value: any) {
                    if (value && value.z === undefined) {
                        this.setPosition(value.x, value.y, this.position.z);
                    } else if (value) {
                        this.setPosition(value.x, value.y, value.z);
                    } else {
                        positionDesc.set!.call(this, value);
                    }
                },
            });
        }
        const setPosition = proto.setPosition;
        // 2.x setPosition returned early when the position did not change (no POSITION_CHANGED);
        // 3.x always emits TRANSFORM_CHANGED, so a listener that re-sets the position recursed forever.
        proto.setPosition = function (this: Node, x: any, y?: number, z?: number) {
            const cur = this.position;
            let nx: number, ny: number, nz: number;
            if (typeof x === 'object' && x) {
                nx = x.x; ny = x.y; nz = x.z === undefined ? cur.z : x.z;
            } else {
                nx = x; ny = y ?? cur.y; nz = z ?? cur.z;
            }
            // 2.x 2D cameras drew whatever their z; 3.x ones must stay in front of the UI plane.
            if (nz === 0 && (this as any).__legacyCameraZ) nz = cur.z || (this as any).__legacyCameraZ;
            if (nx === cur.x && ny === cur.y && nz === cur.z) return;
            return setPosition.call(this, nx, ny, nz);
        };
        // 2.x setScale(s) scaled uniformly and setScale(x, y) kept z; 3.x writes NaN into z.
        const setScale = proto.setScale;
        proto.setScale = function (this: Node, x: any, y?: number, z?: number) {
            if (typeof x === 'number' && y === undefined) {
                // A zero z (2.x `node.scale = 0` before a scale-in tween, which only animates x/y)
                // makes the world matrix singular: 3.x hit tests then miss the node forever.
                return setScale.call(this, x, x, x === 0 ? (this.scale.z || 1) : x);
            }
            if (typeof x === 'number' && z === undefined) {
                return setScale.call(this, x, y, this.scale.z);
            }
            if (typeof x === 'object' && x && x.z === undefined) {
                return setScale.call(this, x.x, x.y, this.scale.z);
            }
            return setScale.call(this, x, y, z);
        };
        const scaleDesc = Object.getOwnPropertyDescriptor(proto, 'scale');
        if (scaleDesc && scaleDesc.set) {
            Object.defineProperty(proto, 'scale', {
                configurable: true,
                enumerable: scaleDesc.enumerable,
                // 2.x node.scale was a number: `untyped.scale /= 2`, `node.scale > 1` read scaleX.
                get (this: Node) {
                    const value: any = scaleDesc.get!.call(this);
                    if (value && !value[Symbol.toPrimitive]) {
                        Object.defineProperty(value, Symbol.toPrimitive, { configurable: true, value (hint: string) { return hint === 'string' ? this.toString() : this.x; } });
                    }
                    return value;
                },
                set(this: Node, value: any) {
                    if (typeof value === 'number') {
                        this.setScale(value);
                    } else if (value && value.z === undefined) {
                        this.setScale(value.x, value.y, this.scale.z);
                    } else {
                        scaleDesc.set!.call(this, value);
                    }
                },
            });
        }
        // 2.x setRotation(deg) / rotation = deg took clockwise degrees; 3.x copies a Quat and a
        // number leaves x/y/z/w undefined (NaN world matrix: the node and its children vanish).
        const setRotation = proto.setRotation;
        proto.setRotation = function (this: Node, x: any, y?: number, z?: number, w?: number) {
            if (typeof x === 'number' && y === undefined) {
                this.angle = -x;
                return;
            }
            return setRotation.call(this, x, y, z, w);
        };
        const rotationDesc = Object.getOwnPropertyDescriptor(proto, 'rotation');
        if (rotationDesc && rotationDesc.set) {
            Object.defineProperty(proto, 'rotation', {
                configurable: true,
                enumerable: rotationDesc.enumerable,
                get: rotationDesc.get,
                set(this: Node, value: any) {
                    if (typeof value === 'number') this.angle = -value;
                    else rotationDesc.set!.call(this, value);
                },
            });
        }
        proto.__legacyTransformPatched = true;
    }
})();

// 2.x culled "default" group nodes with their nearest ancestor's group; 3.x layers are
// not inherited. Default-layer nodes adopt the layer of their nearest non-default ancestor
// (a Canvas' own UI_2D promotion is not inherited) when a scene launches (nested prefab
// instances are expanded at load time) and when a subtree is attached (instantiate).
// Adopted nodes keep reporting groupIndex 0: 2.x physics used the node's own group.
(() => {
    const proto = Node && (Node.prototype as any);
    if (!proto) return;
    if (!proto.__legacyLayerPatched) {
        const DEFAULT_LAYER = Layers.Enum.DEFAULT;
        const inheritedFrom = (node: Node | null) => {
            for (let p = node; p; p = p.parent) {
                if (p.layer !== DEFAULT_LAYER && !p.getComponent(Canvas) && !(p as any).__legacyAdoptedLayer) return p.layer;
                if ((p as any).__legacyAdoptedLayer) return p.layer;
            }
            return 0;
        };
        const walk = (node: Node, inherited: number) => {
            // A component whose script is missing deserializes as null in builds; getComponent
            // would throw on it, so drop the empty slot (2.x skipped missing scripts).
            const comps = (node as any)._components;
            if (Array.isArray(comps) && comps.includes(null)) (node as any)._components = comps.filter(Boolean);
            if (node.layer === DEFAULT_LAYER && inherited) {
                node.layer = inherited;
                (node as any).__legacyAdoptedLayer = true;
            }
            const next = node.getComponent(Canvas) ? inherited : (node.layer !== DEFAULT_LAYER ? node.layer : inherited);
            node.children.forEach((child) => walk(child, next));
        };
        const setParent = proto.setParent;
        proto.setParent = function (this: Node, value: Node | null, keepWorldTransform?: boolean) {
            const result = setParent.call(this, value, keepWorldTransform);
            if (value) walk(this, inheritedFrom(value));
            return result;
        };
        director.on(Director.EVENT_BEFORE_SCENE_LAUNCH, (scene: Node) => {
            scene.children.forEach((child) => walk(child, 0));
        });
        proto.__legacyLayerPatched = true;
        (globalThis as any).__legacyAdoptLayers = (node: Node) => walk(node, inheritedFrom(node.parent));
    }
})();

// Nodes outside the Canvas that a perspective camera draws are the 3D world of the game: their
// models stay in the 3D pass (transparent decals and shadows sort with them by depth).
const inLegacyWorld = (() => {
    let cached: { scene: any; frame: number; cameras: Camera[] } = { scene: null, frame: -1, cameras: [] };
    return (node: Node): boolean => {
        for (let p: Node | null = node; p; p = p.parent) if (p.getComponent(Canvas)) return false;
        const scene = node.scene || director.getScene();
        if (!scene) return false;
        const frame = director.getTotalFrames();
        if (cached.scene !== scene || cached.frame !== frame) cached = { scene, frame, cameras: scene.getComponentsInChildren(Camera) };
        const cameras = cached.cameras.filter((camera) => camera.isValid && camera.enabledInHierarchy && !camera.targetTexture && (camera.visibility & node.layer) !== 0);
        return cameras.length > 0 && cameras.every((camera) => camera.projection === Camera.ProjectionType.PERSPECTIVE);
    };
})();

// A 2.x sprite, label or spine drew wherever a camera saw it. In 3.x it needs a UI root above it:
// nodes created at run time beside the Canvas (new cc.Node('effects') added to the scene) get one.
(() => {
    const proto = UIRenderer && (UIRenderer.prototype as any);
    if (!proto || proto.__legacyRootPatched || !RenderRoot2D) return;
    const onEnable = proto.onEnable;
    proto.onEnable = function (this: any) {
        let top: Node | null = null;
        for (let p: Node | null = this.node; p && p.parent; p = p.parent) {
            if (p.getComponent(RenderRoot2D)) { top = null; break; }
            top = p;
        }
        if (top && this.node.scene && top.parent === this.node.scene) {
            if (!top.getComponent(UITransform)) top.addComponent(UITransform);
            top.addComponent(RenderRoot2D);
        }
        return onEnable && onEnable.call(this);
    };
    proto.__legacyRootPatched = true;
})();

// 2.x drew 3D models / particles placed inside a Canvas in node order with the UI; 3.x
// renders the 3D pass first, so full-screen UI covers them. Models and 3D particles that
// live below a Canvas / RenderRoot2D get a UIMeshRenderer to join the UI draw order.
(() => {
    const hasUIRoot = (node: Node) => {
        for (let p: Node | null = node; p; p = p.parent) {
            if (p.getComponent(RenderRoot2D)) {
                return true;
            }
        }
        return false;
    };
    for (const RendererClass of [MeshRenderer, ParticleSystem] as any[]) {
        if (!RendererClass) continue;
        const proto = RendererClass.prototype;
        if (proto.__legacyUIMeshPatched) {
            continue;
        }
        const onEnable = proto.onEnable;
        proto.onEnable = function (this: any) {
            if (!this.node.getComponent(UIMeshRenderer) && hasUIRoot(this.node) && !inLegacyWorld(this.node)) {
                this.node.addComponent(UIMeshRenderer);
            }
            return onEnable && onEnable.call(this);
        };
        proto.__legacyUIMeshPatched = true;
    }
})();

// UIMeshRenderer draws every model of its renderer with material 0: the trail of a 3D particle
// system came out with the particle shader (nothing visible). It has its own material (1).
(() => {
    const proto = UIMeshRenderer && (UIMeshRenderer.prototype as any);
    if (!proto || typeof proto._render !== 'function' || proto.__legacyTrailMaterialPatched) return;
    const render = proto._render;
    proto._render = function (this: any, batcher: any) {
        const component = this._modelComponent;
        const trail = component && component._trailModule;
        const trailModel = trail && trail.enable && trail.getModel();
        if (!trailModel) return render.call(this, batcher);
        const models = component._collectModels();
        component._detachFromScene();
        const material = component.material;
        const trailMaterial = component.getMaterialInstance(1) || component.processor?.getDefaultTrailMaterial?.() || material;
        for (const model of models) if (model && model.enabled) batcher.commitModel(this, model, model === trailModel ? trailMaterial : material);
        return true;
    };
    proto.__legacyTrailMaterialPatched = true;
})();

// The same for a mesh with several materials below a Canvas (trousers and shoes): every sub mesh came out with the
// picture of the first one. Each sub mesh is handed over alone, with its own material.
(() => {
    const proto = UIMeshRenderer && (UIMeshRenderer.prototype as any);
    if (!proto || typeof proto._render !== 'function' || proto.__legacySubMeshMaterials) return;
    const render = proto._render;
    proto._render = function (this: any, batcher: any) {
        const component = this._modelComponent;
        const materials = component && component.sharedMaterials;
        if (!materials || materials.length < 2 || materials.every((material: any) => !material || material === materials[0]) || component._trailModule) return render.call(this, batcher);
        const models = component._collectModels();
        component._detachFromScene();
        const stamp = director.getTotalFrames();
        for (const model of models) {
            if (!model || !model.enabled) continue;
            const parts = model._subModels;
            if (!Array.isArray(parts) || parts.length < 2) { batcher.commitModel(this, model, component.material); continue; }
            model.updateTransform(stamp);
            model.updateUBOs(stamp);
            try {
                parts.forEach((part: any, i: number) => {
                    model._subModels = [part];
                    batcher.commitModel(this, model, materials[i] ? component.getMaterialInstance(i) : component.material);
                });
            } finally { model._subModels = parts; }
        }
        return true;
    };
    proto.__legacySubMeshMaterials = true;
})();

// 2.x 3D triggers fired against any collider, moved by its node or by physics. The 3.x backends skip
// pairs of static bodies, and a collider without a body is static: give triggers a kinematic one.
(() => {
    const proto = Collider && (Collider.prototype as any);
    const Type = RigidBody && (RigidBody as any).Type;
    if (!proto || !Type || typeof proto.onLoad !== 'function' || proto.__legacyTriggerPatched) return;
    const onLoad = proto.onLoad;
    proto.onLoad = function (this: any) {
        const result = onLoad.call(this);
        if (!this.isTrigger) return result;
        const body: any = this.node.getComponent(RigidBody);
        if (body) {
            if (body.type === Type.STATIC) body.type = Type.KINEMATIC;
        } else {
            this.node.addComponent(RigidBody).type = Type.KINEMATIC;
        }
        return result;
    };
    proto.__legacyTriggerPatched = true;
})();

// The built-in UI images are the same files in 2.x and 3.x, but 3.8 ships them without their
// 9-slice borders: sliced panels, buttons, scroll and progress bars stretched their corners.
const LEGACY_BUILTIN_BORDERS: Record<string, [number, number]> = {
    '951249e0-9f16-456d-8b85-a6ca954da16b': [12, 12], // default_btn_disabled (left/right, top/bottom)
    '20835ba4-6145-4fbc-a58a-051ce700aa3e': [12, 12], // default_btn_normal
    '544e49d6-3f05-4fa8-9a9e-091f98fc2ce8': [12, 12], // default_btn_pressed
    'bd1bcaba-bd7d-4a71-b143-997c882383e4': [12, 12], // default_editbox_bg
    'b730527c-3233-41c2-aaf7-7cdab58f9749': [6, 6], // default_panel
    '24a704da-2867-446d-8d1a-5e920c75e09d': [10, 4], // default_progressbar
    '9fd900dd-221b-4f89-8f2c-fba34243c835': [10, 4], // default_progressbar_bg
    '0da256a2-21f6-481b-90b6-d3643a09179b': [10, 4], // default_scrollbar
    '28765e2f-040a-4c65-8e8c-f9d0bb79d863': [10, 4], // default_scrollbar_bg
    'afc47931-f066-46b0-90be-9fe61f213428': [4, 10], // default_scrollbar_vertical
    'ffb88a8f-af62-48f4-8f1d-3cb606443a43': [4, 10], // default_scrollbar_vertical_bg
};
(() => {
    const proto = SpriteFrame && (SpriteFrame.prototype as any);
    if (!proto || typeof proto.onLoaded !== 'function' || proto.__legacyBordersPatched) return;
    const onLoaded = proto.onLoaded;
    proto.onLoaded = function (this: any) {
        const border = LEGACY_BUILTIN_BORDERS[String(this._uuid || '').split('@')[0]];
        if (border && !this.insetLeft && !this.insetRight && !this.insetTop && !this.insetBottom) {
            [this.insetLeft, this.insetTop] = border;
            [this.insetRight, this.insetBottom] = border;
        }
        return onLoaded.call(this);
    };
    proto.__legacyBordersPatched = true;
})();

// 2.x Material.getProperty() returned typed arrays for vectors and colors (colors
// normalized to 0..1), so gameplay code indexes them: prop[0] * 255. 3.x returns
// Vec*/Color objects; expose the same indexed view on them.
(() => {
    const defineIndex = (proto: any, keys: string[], scale: number) => {
        keys.forEach((key, i) => {
            if (!(String(i) in proto)) {
                Object.defineProperty(proto, String(i), {
                    configurable: true,
                    enumerable: false,
                    get() { return this[key] / scale; },
                    set(value: number) { this[key] = value * scale; },
                });
            }
        });
    };
    defineIndex(Color.prototype, ['r', 'g', 'b', 'a'], 255);
    defineIndex(Vec2.prototype, ['x', 'y'], 1);
    defineIndex(Vec3.prototype, ['x', 'y', 'z'], 1);
    defineIndex(Vec4.prototype, ['x', 'y', 'z', 'w'], 1);
})();

// Inside the UI pass models are drawn in node order (no depth between them), while 2.x
// depth-tested them. Draw a UI character's bone hierarchy (and the meshes attached to
// bones: eyes, mouths, held props) after its skinned meshes by moving the joint roots last.
(() => {
    const proto = SkeletalAnimation && (SkeletalAnimation.prototype as any);
    if (!proto) return;
    if (!proto.__legacyUIOrderPatched) {
        const onEnable = proto.onEnable;
        proto.onEnable = function (this: SkeletalAnimation) {
            const node = this.node;
            let inUI = false;
            for (let p: Node | null = node; p; p = p.parent) {
                if (p.getComponent(RenderRoot2D)) {
                    inUI = true;
                    break;
                }
            }
            if (inUI) {
                const roots = new Set<string>();
                node.getComponentsInChildren(SkinnedMeshRenderer).forEach((r) => {
                    (r.skeleton?.joints || []).forEach((path) => roots.add(path.split('/')[0]));
                });
                node.children.filter((child) => roots.has(child.name)).forEach((child) => child.setSiblingIndex(node.children.length - 1));
            }
            return onEnable && onEnable.call(this);
        };
        proto.__legacyUIOrderPatched = true;
    }
})();

// 2.x exposed the box2d body as rigidBody._b2Body; 3.x keeps it at rigidBody.impl.impl
// (box2d backend only).
(() => {
    const proto = RigidBody2D && (RigidBody2D.prototype as any);
    if (!proto || '_b2Body' in proto) return;
    Object.defineProperty(proto, '_b2Body', {
        configurable: true,
        get(this: any) { return this.impl && this.impl.impl; },
    });
})();

// 2.x tween(node).to(t, { position: Vec2, scale: number }) worked on 2D nodes; in 3.x
// position/scale are Vec3 and interpolating toward a Vec2/number yields NaN (the node
// vanishes). Normalize those props to Vec3 when the tween is built.
(() => {
    const proto = Tween && (Tween.prototype as any);
    if (!proto) return;
    if (proto.__legacyPropsPatched) return;
    // 2.x gave a custom progress(start, end, current, t) the whole vector or color; 3.x calls it
    // for x, y, z apart with numbers unless the property asks for whole values.
    const whole = {
        legacyProgress: false,
        clone: (v: any) => v.clone(),
        add: (a: any, b: any) => a.clone().add(b),
        sub: (a: any, b: any) => a.clone().subtract(b),
    };
    const isWrapped = (v: any) => v && typeof v === 'object' && v.value !== undefined && (v.easing || v.progress);
    const normalize = (tweenObj: any, props: any, relative: boolean, opts?: any): any => {
        if (!props || typeof props !== 'object') return props;
        let out = normalizeValues(tweenObj, props, relative);
        for (const name of Object.keys(out)) {
            const prop = out[name];
            const wrapped = isWrapped(prop);
            const value = wrapped ? normalizeValues(tweenObj, { [name]: prop.value }, relative)[name] : prop;
            const custom = (wrapped && prop.progress) || opts?.progress;
            const asWhole = custom && value && typeof value === 'object' && typeof value.clone === 'function';
            if (!asWhole && (!wrapped || value === prop.value)) continue;
            if (out === props) out = { ...props };
            out[name] = { ...(wrapped ? prop : null), value, ...(asWhole ? whole : null) };
        }
        return out;
    };
    const normalizeValues = (tweenObj: any, props: any, relative: boolean) => {
        const target = tweenObj._target;
        if (target && !(target instanceof Node)) return props;
        const node = target as Node | null;
        let out = props;
        const pos = props.position;
        if (pos && typeof pos === 'object' && !(pos instanceof Vec3) && typeof pos.x === 'number' && typeof pos.z !== 'number') {
            out = { ...out, position: new Vec3(pos.x, pos.y, relative ? 0 : (node ? node.position.z : 0)) };
        }
        if (typeof props.scale === 'number') {
            const s = props.scale;
            out = { ...out, scale: relative ? new Vec3(s, s, 0) : new Vec3(s, s, s) }; // 2.x numeric scale is uniform
        }
        return out;
    };
    for (const [name, relative] of [['to', false], ['by', true]] as [string, boolean][]) {
        const original = proto[name];
        proto[name] = function (this: any, duration: number, props: any, opts?: any) {
            return original.call(this, duration, normalize(this, props, relative, opts), opts);
        };
    }
    const set = proto.set;
    proto.set = function (this: any, props: any) { return set.call(this, normalize(this, props, false)); };
    proto.__legacyPropsPatched = true;
})();

// 2.x starts a new tween even when its target is initially inactive. It can then activate
// the target from a callback. Keep 3.x event registration for later pauses and destruction.
(() => {
    if (!TweenSystem || !director || !Director) return;
    const patch = () => {
        const manager = TweenSystem.instance?.ActionManager;
        if (!manager) return;
        const original = manager.addAction;
        manager.addAction = function <T>(action: Parameters<typeof original>[0], target: T, paused: boolean, bindNodeState = true) {
            const firstInactive = action && !paused && bindNodeState && target instanceof Node && !target.active
                && this.getNumberOfRunningActionsInTarget(target) === 0;
            original.call(this, action, target, paused, bindNodeState);
            if (firstInactive) this.resumeTarget(target);
        };
    };
    if (TweenSystem.instance) patch();
    else director.once(Director.EVENT_INIT, patch);
})();

// 2.x node.groupIndex / node.group: group i is layer 1 << i (default group -> DEFAULT layer),
// and changing it also moved the node's colliders to that collision group.
declare module 'cc' {
    interface Node {
        /** @deprecated 2.x: use node.layer and collider.group */
        groupIndex: number;
        /** @deprecated 2.x: use node.layer (Layers.nameToLayer) and collider.group */
        group: string;
    }
}
(() => {
    const proto = Node && (Node.prototype as any);
    if (!proto) return;
    if ('groupIndex' in proto) return;
    const DEFAULT_LAYER = Layers.Enum.DEFAULT;
    const nodesWithLegacyGroup = new WeakSet<Node>();
    const indexOf = (layer: number) => (layer === DEFAULT_LAYER || !layer || (layer & (layer - 1)) !== 0 ? 0 : Math.log2(layer));
    const setIndex = (node: Node, index: number) => {
        nodesWithLegacyGroup.add(node);
        // Layer taken over by legacy-camera-targets (render routing): keep the group aside.
        if ((node as any).__legacyGroupIndex !== undefined) {
            (node as any).__legacyGroupIndex = index;
            for (const comp of node.components as any[]) if (Collider2D && comp instanceof Collider2D) comp.group = 1 << index;
            return;
        }
        const old = node.layer;
        const layer = index > 0 ? 1 << index : DEFAULT_LAYER;
        const follow = (n: Node) => n.children.forEach((c) => { if (c.layer === old || (c as any).__legacyAdoptedLayer) { c.layer = layer; follow(c); } });
        follow(node);
        node.layer = layer;
        (node as any).__legacyAdoptedLayer = false;
        // 3.x: a Collider2D has its own group; 3D colliders take the group of the node's
        // RigidBody (DEFAULT without one), so a static 2.x collider gets a STATIC body.
        let has3D = false;
        for (const comp of node.components as any[]) {
            if (Collider2D && comp instanceof Collider2D) comp.group = 1 << index;
            else if (Collider && comp instanceof Collider) has3D = true;
        }
        if (has3D && RigidBody) {
            let body = node.getComponent(RigidBody);
            if (!body && index > 0) {
                body = node.addComponent(RigidBody);
                body.type = RigidBody.Type.STATIC;
            }
            if (body) body.group = 1 << index;
        }
    };
    Object.defineProperty(proto, 'groupIndex', {
        configurable: true,
        get(this: Node) {
            const kept = (this as any).__legacyGroupIndex;
            if (kept !== undefined) return kept;
            return (this as any).__legacyAdoptedLayer ? 0 : indexOf(this.layer);
        },
        set(this: Node, value: number) { setIndex(this, value | 0); },
    });
    Object.defineProperty(proto, 'group', {
        configurable: true,
        get(this: Node) { const i = (this as any).groupIndex; return i ? Layers.layerToName(i) : 'default'; },
        set(this: Node, name: string) {
            const i = name === 'default' ? 0 : Layers.nameToLayer(name);
            if (i >= 0) setIndex(this, i);
        },
    });
    // 2.x read the group from the node even when a collider was created after the group was set.
    // Keep native 3.x collider groups independent unless the script used the legacy setter.
    const addComponent = proto.addComponent;
    if (typeof addComponent === 'function') {
        proto.addComponent = function (this: Node, ...args: any[]) {
            const component = addComponent.apply(this, args);
            if (Collider2D && component instanceof Collider2D && nodesWithLegacyGroup.has(this)) {
                component.group = 1 << this.groupIndex;
            }
            return component;
        };
    }
})();

// 2.x tween(node).bezierTo/bezierBy(duration, c1, c2, to): cubic bezier on x/y (3.x removed them).
declare module 'cc' {
    interface Tween<T> {
        /** @deprecated 2.x: cubic bezier move to `to` through control points c1, c2 */
        bezierTo(duration: number, c1: Vec2 | Vec3, c2: Vec2 | Vec3, to: Vec2 | Vec3, opts?: any): Tween<T>;
        /** @deprecated 2.x: relative cubic bezier move */
        bezierBy(duration: number, c1: Vec2 | Vec3, c2: Vec2 | Vec3, to: Vec2 | Vec3, opts?: any): Tween<T>;
    }
    interface RigidBody2D {
        /** @deprecated 2.x: box2d body */
        _b2Body: any;
        /** @deprecated 2.x: b2Body active flag */
        active: boolean;
        /** @deprecated 2.x: use the node's world transform for active bodies */
        getWorldPosition(out?: Vec2): Vec2;
        /** @deprecated 2.x: returns clockwise degrees */
        getWorldRotation(): number;
    }
}
(() => {
    const proto = Tween && (Tween.prototype as any);
    if (!proto) return;
    if (proto.bezierTo) return;
    const bz = (a: number, b: number, c: number, d: number, t: number) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; };
    const add = (name: string, relative: boolean) => {
        proto[name] = function (this: any, duration: number, c1: Vec2, c2: Vec2, to: Vec2, opts?: any) {
            let sx = 0, sy = 0;
            const ease = typeof opts?.easing === 'string' ? (easing as any)[opts.easing] : opts?.easing;
            // The node comes from the running action: a nested tween() (inside sequence/parallel) has
            // no _target of its own.
            return this.call((target: Node) => { const p = (target || this._target as Node).position; sx = p.x; sy = p.y; })
                .to(duration, {}, {
                    onUpdate: (n: Node, t: number) => {
                        const k = ease ? ease(t) : t;
                        const ox = relative ? sx : 0, oy = relative ? sy : 0;
                        n.setPosition(bz(sx, ox + c1.x, ox + c2.x, ox + to.x, k), bz(sy, oy + c1.y, oy + c2.y, oy + to.y, k), n.position.z);
                    },
                });
        };
    };
    add('bezierTo', false);
    add('bezierBy', true);
})();

declare module 'cc' {
    interface Renderer {
        setMaterial(index: number, material: Material | null): void;
    }
}

// 2.x renderer.getMaterial(i) returned the renderer's own material variant (instance) and
// setMaterial took (index, material); 3.x getMaterial is the shared asset and setMaterial is
// (material, index).
(() => {
    const proto = Renderer && (Renderer.prototype as any);
    if (!proto) return;
    if (proto.__legacyMaterialPatched) return;
    proto.getMaterial = function (this: Renderer, idx: number) { return this.getMaterialInstance(idx); };
    const setShared = proto.setSharedMaterial;
    proto.setMaterial = function (this: any, a: any, b: any) {
        if (typeof a === 'number') {
            // A 2.x mask had no sprite; the 3.x one on its node draws the stencil with a material of its own.
            if (this instanceof Sprite && this.node?.getComponent(Mask)) return;
            if (this instanceof UIRenderer && a === 0) { this.customMaterial = b; return; }
            return setShared.call(this, b, a);
        }
        return setShared.call(this, a, b);
    };
    proto.__legacyMaterialPatched = true;
})();

// A legacy Graphics can use the flat 2D base effect. A custom material needs its
// own local transform define because Graphics only sets it for the built-in material.
(() => {
    const proto = Graphics?.prototype;
    const onEnable = proto?.onEnable;
    if (!onEnable) return;
    proto.onEnable = function (this: Graphics) {
        onEnable.call(this);
        if (this.customMaterial?.uuid === '6f801092-0c37-4f30-89ef-c8d960825b36') {
            this.getMaterialInstance(0)?.recompileShaders({ USE_LOCAL: true });
        }
    };
})();

// 2.x cc.Material API: create/createWithBuiltin, define()/getDefine(), `effect.passes`, and the
// property names of the 2.x built-in unlit effect.
const LEGACY_MATERIAL_NAMES: { [name: string]: string } = { diffuseTexture: 'mainTexture', texture: 'mainTexture', diffuseColor: 'mainColor', USE_DIFFUSE_TEXTURE: 'USE_TEXTURE' };
(() => {
    const cls = Material as any;
    const proto = cls && cls.prototype;
    if (!proto || proto.__legacyMaterialApiPatched) return;
    const has = (material: any, name: string, passIdx?: number) => material.passes.some((pass: any, i: number) => (passIdx === undefined || i === passIdx) && !!pass.getHandle(name));
    const alias = (material: any, name: string, passIdx?: number) => {
        const other = LEGACY_MATERIAL_NAMES[name];
        return other && !has(material, name, passIdx) && has(material, other) ? other : name;
    };
    const setProperty = proto.setProperty;
    proto.setProperty = function (this: any, name: string, value: any, passIdx?: any) {
        const pass = typeof passIdx === 'number' ? passIdx : undefined;
        const target = alias(this, name, pass);
        if (value === undefined) value = null;
        // 2.x ignored a property the effect does not have.
        if (this.passes.length && !has(this, target, pass)) return undefined;
        if (Array.isArray(value) && value.length >= 2 && value.length <= 4 && value.every(item => typeof item === 'number')) {
            const uniformPass = this.passes.find((entry: any, index: number) =>
                (pass === undefined || pass === index) && entry.getHandle(target));
            const handle = uniformPass?.getHandle(target);
            const type = handle && uniformPass.constructor.getTypeFromHandle?.(handle);
            const count = handle && uniformPass.constructor.getCountFromHandle?.(handle);
            // Numeric arrays were accepted for single vector uniforms by 2.x. Leave real uniform arrays as arrays.
            if (count === 1) {
                if (value.length === 2 && (type === gfx.Type.FLOAT2 || type === gfx.Type.INT2)) value = new Vec2(...value as [number, number]);
                if (value.length === 3 && (type === gfx.Type.FLOAT3 || type === gfx.Type.INT3)) value = new Vec3(...value as [number, number, number]);
                if (value.length === 4 && (type === gfx.Type.FLOAT4 || type === gfx.Type.INT4)) value = new Vec4(...value as [number, number, number, number]);
            }
        }
        return setProperty.call(this, target, value, pass);
    };
    const getProperty = proto.getProperty;
    proto.getProperty = function (this: any, name: string, passIdx?: any) {
        const pass = typeof passIdx === 'number' && passIdx < this.passes.length ? passIdx : undefined;
        return getProperty.call(this, alias(this, name, pass), pass);
    };
    const toMacro = (value: any) => value;
    defineOn(proto, 'define', function (this: any, name: string, value: any, passIdx?: number) {
        const macro = LEGACY_MATERIAL_NAMES[name] || name;
        const overrides = { [macro]: toMacro(value) };
        if (this.parent) { this.recompileShaders(overrides, passIdx); return; }
        if (!this._effectAsset) return;
        const count = this._effectAsset.techniques[this._techIdx || 0].passes.length;
        for (let i = 0; i < count; i++) if (passIdx === undefined || passIdx === i) this._defines[i] = { ...this._defines[i], ...overrides };
        this._update(true);
    });
    defineOn(proto, 'getDefine', function (this: any, name: string, passIdx?: number) {
        const macro = LEGACY_MATERIAL_NAMES[name] || name;
        // Declared macros without a value read as 0/false in 2.x, unknown ones as undefined.
        for (const [i, pass] of this.passes.entries()) {
            if (passIdx !== undefined && passIdx !== i) continue;
            if (pass.defines && macro in pass.defines) return pass.defines[macro];
        }
        return undefined;
    });
    defineAccessor(proto, 'effect', (material: any) => ({ passes: material.passes, _passes: material.passes, _asset: material.effectAsset, name: material.effectName }));
    defineOn(cls, 'create', (effect: any, techniqueIndex = 0) => {
        const material = new Material();
        if (effect) material.initialize({ effectAsset: effect, technique: techniqueIndex });
        return material;
    });
    defineOn(cls, 'createWithBuiltin', (name: string, techniqueIndex = 0) => {
        const material = new Material();
        if (name === 'unlit') {
            // The 2.x built-in unlit always blended and drew both faces: technique alpha-blend.
            material.initialize({ effectName: 'builtin-unlit', technique: 3, states: { depthStencilState: { depthWrite: techniqueIndex === 0 } } as any });
        } else material.initialize({ effectName: name === '2d-sprite' ? 'for2d/builtin-sprite' : EffectAsset.get(`builtin-${name}`) ? `builtin-${name}` : 'builtin-standard' });
        return material;
    });
    if (MeshRenderer) defineOn(MeshRenderer.prototype, 'getMaterials', function (this: MeshRenderer) { return this.sharedMaterials.map((_, i) => this.getMaterialInstance(i)); });
    // 2.x kept the local bounds of the mesh on the renderer.
    if (MeshRenderer) defineAccessor(MeshRenderer.prototype, '_boundingBox', (renderer: any) => {
        const struct = renderer.mesh && renderer.mesh.struct;
        const box = new geometry.AABB();
        if (struct && struct.minPosition && struct.maxPosition) geometry.AABB.fromPoints(box, struct.minPosition, struct.maxPosition);
        return box;
    });
    proto.__legacyMaterialApiPatched = true;
})();

// 2.x Button.enableAutoGrayEffect: grey picture while the button is not interactable (unless the
// Sprite transition has a disabled frame). LegacyButtonGray switches it on for converted buttons.
(() => {
    const proto = Button && (Button.prototype as any);
    if (!proto || proto.__legacyAutoGrayPatched || typeof proto._updateState !== 'function') return;
    const updateState = proto._updateState;
    const apply = (button: any) => {
        const sprite: Sprite | null = (button.target || button.node)?.getComponent(Sprite) || null;
        if (!sprite) return;
        const ownFrame = button.transition === Button.Transition.SPRITE && !!button.disabledSprite;
        const gray = !!button.__legacyAutoGray && !button.interactable && !ownFrame;
        const own = button.__legacyGrayMaterial;
        if (!own) { sprite.grayscale = gray; return; }
        // A button saved while disabled has the gray material as the material of its picture.
        if (button.__legacyGrayShown === undefined && sprite.customMaterial === own) button.__legacyGrayShown = true;
        if (gray === !!button.__legacyGrayShown) return;
        button.__legacyGrayShown = gray;
        if (gray) button.__legacyNormalMaterial = sprite.customMaterial;
        sprite.customMaterial = gray ? own : button.__legacyNormalMaterial || null;
    };
    proto._updateState = function (this: any, ...args: any[]) {
        const result = updateState.apply(this, args);
        if (this.__legacyAutoGray) apply(this);
        return result;
    };
    defineAccessor(proto, 'enableAutoGrayEffect', (button: any) => !!button.__legacyAutoGray, (button: any, value: boolean) => {
        button.__legacyAutoGray = !!value;
        apply(button);
    });
    proto.__legacyAutoGrayPatched = true;
})();

// Smaller 2.x members of the 3D classes.
(() => {
    const quat: any = Quat && Quat.prototype;
    defineOn(quat, 'toEuler', function (this: Quat, out?: Vec3) { return Quat.toEuler(out || new Vec3(), this); });
    defineOn(quat, 'fromEuler', function (this: Quat, euler: Vec3) { return Quat.fromEuler(this, euler.x, euler.y, euler.z); });
    defineAccessor(Camera && Camera.prototype, 'ortho', (camera: Camera) => camera.projection === Camera.ProjectionType.ORTHO,
        (camera: Camera, value: boolean) => { camera.projection = value ? Camera.ProjectionType.ORTHO : Camera.ProjectionType.PERSPECTIVE; });
    const particles: any = ParticleSystem && ParticleSystem.prototype;
    defineAccessor(particles, 'startRotation', (ps: any) => ps.startRotationZ, (ps: any, value: any) => { ps.startRotationZ = value; });
    defineAccessor(particles, 'startSize', (ps: any) => ps.startSizeX, (ps: any, value: any) => { ps.startSizeX = value; });
    for (const name of ['velocityScale', 'lengthScale', 'renderMode']) defineAccessor(particles, name, (ps: any) => ps.renderer[name], (ps: any, value: any) => { ps.renderer[name] = value; });
    const renderer: any = MeshRenderer && MeshRenderer.prototype;
    defineAccessor(renderer, 'receiveShadows', (r: any) => !!r.receiveShadow, (r: any, value: boolean) => { r.receiveShadow = value ? 1 : 0; });
    defineAccessor(renderer, 'enableAutoBatch', (r: any) => !!r.__legacyAutoBatch, (r: any, value: boolean) => { r.__legacyAutoBatch = value; });
    // 2.x mesh.subDatas: raw index (16 bit) and vertex bytes of every sub mesh.
    defineAccessor(Mesh && Mesh.prototype, 'subDatas', (mesh: any) => {
        if (mesh.__legacySubDatas) return mesh.__legacySubDatas;
        const { struct, data } = mesh;
        const bytes = (view: any) => new Uint8Array(data.buffer, data.byteOffset + view.offset, view.length);
        const list = (struct.primitives || []).map((primitive: any) => {
            const vertex = struct.vertexBundles[primitive.vertexBundelIndices[0]].view;
            const index = primitive.indexView;
            const raw = index && bytes(index);
            // Count checks read iData.length / 2: keep two bytes per index for 32 bit meshes too.
            return { iData: raw && index.stride === 4 ? new Uint8Array(new Uint16Array(new Uint32Array(raw.slice().buffer)).buffer) : raw, vData: bytes(vertex), vfm: { _bytes: vertex.stride } };
        });
        Object.defineProperty(mesh, '__legacySubDatas', { configurable: true, enumerable: false, value: list });
        return list;
    });
    if (macro) for (const [name, value] of [['MAX_ZINDEX', 32767], ['MIN_ZINDEX', -32768]] as [string, number][]) if ((macro as any)[name] === undefined) (macro as any)[name] = value;
    // node.cleanup(): stop the actions, tweens and schedules of a node.
    defineOn(Node.prototype, 'cleanup', function (this: Node) {
        this.stopAllActions();
        for (const component of this.components) component.unscheduleAllCallbacks();
    });
})();

// The builtin 3.8 pipeline draws shadow maps only for cameras that see the DEFAULT layer. A 2.x
// world camera renders its own group: give perspective cameras the full pipeline when the main
// light casts shadows.
(() => {
    if (!director) return;
    const install = () => {
        const builder: any = (cclegacy as any).rendering?.getCustomPipeline?.('Builtin');
        if (!builder || typeof builder._setupCameraConfigs !== 'function' || builder.__legacyShadowPatched) return;
        const setup = builder._setupCameraConfigs;
        builder._setupCameraConfigs = function (this: any, ppl: any, camera: any, pipelineConfigs: any, cameraConfigs: any) {
            setup.call(this, ppl, camera, pipelineConfigs, cameraConfigs);
            if (cameraConfigs.enableMainLightShadowMap && camera.projectionType === 1) cameraConfigs.enableFullPipeline = true;
        };
        builder.__legacyShadowPatched = true;
    };
    director.on(Director.EVENT_BEFORE_SCENE_LAUNCH, install);
})();

// Spine 3.5 (Creator 1.x): attachment.updateWorldVertices(slot, premultiplied) returned
// [x, y, r, g, b, a, u, v] per vertex; games read the positions (colliders that follow a slot).
(() => {
    const add = () => {
        const spine: any = sp && (sp as any).spine;
        if (!spine) return;
        const spread = (flat: number[]) => {
            const out: number[] = [];
            for (let i = 0; i < flat.length; i += 2) out.push(flat[i], flat[i + 1], 1, 1, 1, 1, 0, 0);
            return out;
        };
        const region = spine.RegionAttachment && spine.RegionAttachment.prototype;
        if (region && !region.updateWorldVertices) region.updateWorldVertices = function (this: any, slot: any) {
            const flat = new Array(8).fill(0);
            this.computeWorldVertices(slot.bone, flat, 0, 2);
            return spread(flat);
        };
        const mesh = spine.VertexAttachment && spine.VertexAttachment.prototype;
        if (mesh && !mesh.updateWorldVertices) mesh.updateWorldVertices = function (this: any, slot: any) {
            const flat = new Array(this.worldVerticesLength).fill(0);
            this.computeWorldVertices(slot, 0, flat.length, flat, 0, 2);
            return spread(flat);
        };
    };
    add();
    if (director && Director) director.once(Director.EVENT_BEFORE_SCENE_LAUNCH, add);
})();

// A spine with a custom material gets one material instance in 3.8 for all its slots, so the slot
// drawn last decides the blend mode of the others. 2.x kept one variant per blend mode.
(() => {
    const proto = sp && sp.Skeleton && (sp.Skeleton.prototype as any);
    if (!proto || proto.__legacyBlendPatched || typeof proto.getMaterialForBlendAndTint !== 'function') return;
    const original = proto.getMaterialForBlendAndTint;
    proto.getMaterialForBlendAndTint = function (this: any, src: any, dst: any, type: any) {
        const cache = this._materialCache;
        const own = this._customMaterialInstance;
        if (cache[`${type}/${src}/${dst}`] || !own || !Object.keys(cache).some((key) => cache[key] === own)) return original.call(this, src, dst, type);
        this._customMaterialInstance = null;
        try {
            const material = original.call(this, src, dst, type);
            // Values a script set on the renderer's material apply to every slot.
            (own._props || []).forEach((props: any, pass: number) => {
                for (const name of Object.keys(props || {})) if (pass < material.passes.length) material.setProperty(name, props[name], pass);
            });
            return material;
        } finally {
            this._customMaterialInstance = own;
        }
    };
    proto.__legacyBlendPatched = true;
})();

// 2.x read colour strings two digits at a time, so '#00000' or '#12' still gave a colour. 3.x parses
// the whole number: the alpha of a string of the wrong length ends up as 0.
(() => {
    const cls = Color as any;
    if (!cls || cls.__legacyHexPatched) return;
    const pair = (hex: string, at: number, fallback: number) => (parseInt(hex.substr(at, 2), 16) || fallback).toString(16).padStart(2, '0');
    const normalize = (value: any) => {
        if (typeof value !== 'string') return value;
        const hex = value[0] === '#' ? value.substring(1) : value;
        if (/^(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(hex)) return value;
        return `#${pair(hex, 0, 0)}${pair(hex, 2, 0)}${pair(hex, 4, 0)}${pair(hex, 6, 255)}`;
    };
    const own = cls.prototype.fromHEX;
    cls.prototype.fromHEX = function (hex: any) { return own.call(this, normalize(hex)); };
    const from = cls.fromHEX;
    if (from) cls.fromHEX = function (out: any, hex: any) { return from.call(cls, out, normalize(hex)); };
    cls.__legacyHexPatched = true;
})();

// 2.x light.intensity scaled the colour of every light type. The 2.x ambient light (kept as a
// plain cc.Light) lit the scene: 3.x reads that from the scene globals.
(() => {
    const proto = Light && (Light.prototype as any);
    if (!proto || 'intensity' in proto) return;
    const isAmbient = (light: any) => !(DirectionalLight && light instanceof DirectionalLight) && !(SphereLight && light instanceof SphereLight) && !(SpotLight && light instanceof SpotLight);
    const applyAmbient = (light: any) => {
        const ambient = director.getScene()?.globals.ambient;
        if (!ambient) return;
        ambient.skyLightingColor = light._color;
        ambient.groundLightingColor = light._color;
        if (light.__legacyIntensity !== undefined) ambient.skyIllum = light.__legacyIntensity;
    };
    Object.defineProperty(proto, 'intensity', {
        configurable: true,
        get(this: any) {
            if (isAmbient(this)) return this.__legacyIntensity ?? director.getScene()?.globals.ambient.skyIllum ?? 1;
            return DirectionalLight && this instanceof DirectionalLight ? this.illuminance : this.luminance;
        },
        set(this: any, value: number) {
            if (isAmbient(this)) { this.__legacyIntensity = value; applyAmbient(this); return; }
            if (DirectionalLight && this instanceof DirectionalLight) this.illuminance = value;
            else this.luminance = value;
        },
    });
    const color = Object.getOwnPropertyDescriptor(proto, 'color');
    if (color && color.set) {
        Object.defineProperty(proto, 'color', {
            configurable: true,
            get: color.get,
            set(this: any, value: Color) { color.set!.call(this, value); if (isAmbient(this)) applyAmbient(this); },
        });
    }
})();

// 2.x cc.RigidBody spoke pixels: linearVelocity in px/s, angularVelocity in clockwise deg/s,
// forces/impulses in px units (the engine divided by PTM_RATIO 32 before box2d). 3.x
// RigidBody2D hands the values to box2d unchanged (m/s, counter-clockwise rad/s), so 2.x
// game code moved bodies 32x too fast. The public API keeps the 2.x units; serialized
// values are converted by the migrator and box2d reads them directly.
// A project whose scripts were rewritten for 3.x units sets `legacyPhysics2DUnits.enabled = false`.
export const legacyPhysics2DUnits = { enabled: true };
(() => {
    const proto = RigidBody2D && (RigidBody2D.prototype as any);
    if (!proto || proto.__legacyUnitsPatched) return;
    proto.__legacyUnitsPatched = true;
    const PTM = 32;
    const DEG = Math.PI / 180;
    const on = () => legacyPhysics2DUnits.enabled;
    const linear = Object.getOwnPropertyDescriptor(proto, 'linearVelocity');
    const angular = Object.getOwnPropertyDescriptor(proto, 'angularVelocity');
    if (linear && linear.get && linear.set) {
        Object.defineProperty(proto, 'linearVelocity', {
            configurable: true,
            enumerable: linear.enumerable,
            get(this: any) {
                const v: Vec2 = linear.get!.call(this);
                return on() ? new Vec2(v.x * PTM, v.y * PTM) : v;
            },
            set(this: any, v: Vec2) {
                linear.set!.call(this, on() && v ? new Vec2(v.x / PTM, v.y / PTM) : v);
            },
        });
    }
    if (angular && angular.get && angular.set) {
        Object.defineProperty(proto, 'angularVelocity', {
            configurable: true,
            enumerable: angular.enumerable,
            get(this: any) { const v = angular.get!.call(this); return on() ? -v / DEG : v; },
            set(this: any, v: number) { angular.set!.call(this, on() ? -v * DEG : v); },
        });
    }
    const scaled = (name: string, convert: (args: any[]) => any[]) => {
        const fn = proto[name];
        if (typeof fn !== 'function') return;
        proto[name] = function (this: any, ...args: any[]) { return fn.apply(this, on() ? convert(args) : args); };
    };
    const vec = (v: any) => (v ? new Vec2(v.x / PTM, v.y / PTM) : v);
    scaled('applyForce', (a) => [vec(a[0]), ...a.slice(1)]);
    scaled('applyForceToCenter', (a) => [vec(a[0]), ...a.slice(1)]);
    scaled('applyLinearImpulse', (a) => [vec(a[0]), ...a.slice(1)]);
    scaled('applyLinearImpulseToCenter', (a) => [vec(a[0]), ...a.slice(1)]);
    scaled('applyTorque', (a) => [a[0] / PTM, ...a.slice(1)]);
    scaled('applyAngularImpulse', (a) => [a[0] / PTM / PTM, ...a.slice(1)]);
    const inertia = proto.getInertia;
    if (typeof inertia === 'function') proto.getInertia = function (this: any) { const i = inertia.call(this); return on() ? i * PTM * PTM : i; };
})();

// 3D particle trails: the 3.8 TrailModule sizes its buffers from startLifetime * 60 * count, so
// a 2.x "persistent" particle (huge startLifetime, e.g. a ball trail) allocates hundreds of
// thousands of segments (50+ MB per trail, beyond the Uint16 index range) and, until its
// first update, draws the whole zero-filled buffer: a trail that never played costs over a
// million triangles every frame. Cap the segment count and draw nothing before the first update.
const LEGACY_TRAIL_MAX_SEGMENTS = 8192;
(() => {
    const proto = ParticleSystem && (ParticleSystem.prototype as any);
    if (!proto || proto.__legacyTrailPatched || typeof proto.onLoad !== 'function') return;
    proto.__legacyTrailPatched = true;
    const patchTrail = (trail: any) => {
        const trailProto = trail && Object.getPrototypeOf(trail);
        if (!trailProto || trailProto.__legacyTrailPatched || typeof trailProto.rebuild !== 'function') return;
        trailProto.__legacyTrailPatched = true;
        const rebuild = trailProto.rebuild;
        trailProto.rebuild = function (this: any, ...args: any[]) {
            if (this._trailNum > LEGACY_TRAIL_MAX_SEGMENTS) this._trailNum = LEGACY_TRAIL_MAX_SEGMENTS;
            const result = rebuild.apply(this, args);
            const subModel = this._trailModel && this._trailModel.subModels && this._trailModel.subModels[0];
            if (subModel && subModel.inputAssembler) subModel.inputAssembler.indexCount = 0;
            return result;
        };
    };
    const onLoad = proto.onLoad;
    proto.onLoad = function (this: any, ...args: any[]) {
        patchTrail(this._trailModule);
        return onLoad.apply(this, args);
    };
})();

// The 2.4 gradient extrapolated to opaque alpha outside authored keys. 3.8 extrapolates to
// transparent, making the start of a migrated flash disappear when its first key is after zero.
(() => {
    const proto = Gradient && (Gradient.prototype as any);
    if (!proto || proto.__legacyAlphaEdges || typeof proto.getAlpha !== 'function') return;
    proto.__legacyAlphaEdges = true;
    const getAlpha = proto.getAlpha;
    proto.getAlpha = function (this: any, time: number) {
        const keys = this.alphaKeys;
        if (keys?.length > 1) {
            const age = time - Math.floor(time);
            const first = keys[0];
            const last = keys[keys.length - 1];
            if (age < first.time) return 255 + (first.alpha - 255) * (age / first.time);
            if (age > last.time) return last.alpha + (255 - last.alpha) * ((age - last.time) / (1 - last.time));
        }
        return getAlpha.call(this, time);
    };
})();

// 3D particles: 3.8 changed how particles move, so 2.x bursts spread and fell differently.
//   - "limit velocity" damped the speed of the current frame only; 3.x writes the damped speed back, which
//     damps it again every frame: sparks stopped near their origin and stretched beams stayed short.
//   - gravity of a system simulated in local space pulled along the local -y; 3.x turns it to the world's.
//   - velocity / force modules set to the other space than the simulation were rotated by the node; 3.8
//     never calls their update().
//   - random velocity curves in 2.4 shared one sample across all axes and the speed modifier.
(() => {
    const proto = ParticleSystem && (ParticleSystem.prototype as any);
    if (!proto || proto.__legacyMotionPatched || typeof proto.onLoad !== 'function') return;
    proto.__legacyMotionPatched = true;
    const patch = (object: any, method: string, wrap: (original: any) => any) => {
        const owner = object && Object.getPrototypeOf(object);
        if (!owner || typeof owner[method] !== 'function' || owner[method].__legacyMotion) return;
        owner[method] = wrap(owner[method]);
        owner[method].__legacyMotion = true;
    };
    const keepVelocity = (animate: any) => function (this: any, p: any, dt: number) {
        const { x, y, z } = p.velocity;
        animate.call(this, p, dt);
        p.velocity.set(x, y, z);
    };
    const followSpace = (animate: any) => function (this: any, p: any, dt: number) {
        const ps = this.target && this.target._particleSystem;
        if (ps && ps.simulationSpace !== this.space && this.__legacyFrame !== director.getTotalFrames()) {
            this.__legacyFrame = director.getTotalFrames();
            this.update(ps.simulationSpace, ps.node.getWorldMatrix());
        }
        animate.call(this, p, dt);
    };
    const correlatedVelocity = (animate: any) => {
        const velocity = new Vec3();
        const isRandom = (curve: any) => curve?.mode === 2 || curve?.mode === 3;
        return followSpace(function (this: any, p: any, dt: number) {
            const { x, y, z, speedModifier } = this;
            if (!isRandom(x) && !isRandom(y) && !isRandom(z) && !isRandom(speedModifier)) {
                return animate.call(this, p, dt);
            }
            const age = 1 - p.remainingLifetime / p.startLifetime;
            const sample = pseudoRandom(p.randomSeed + 197866);
            velocity.set(x.evaluate(age, sample), y.evaluate(age, sample), z.evaluate(age, sample));
            if (this.needTransform) Vec3.transformQuat(velocity, velocity, this.rotation);
            Vec3.add(p.animatedVelocity, p.animatedVelocity, velocity);
            Vec3.add(p.ultimateVelocity, p.velocity, p.animatedVelocity);
            Vec3.multiplyScalar(p.ultimateVelocity, p.ultimateVelocity, speedModifier.evaluate(age, sample));
        });
    };
    const NO_GRAVITY = { mode: 0, constant: 0, isZero: () => true, evaluate: () => 0 };
    const localGravity = (updateParticles: any) => function (this: any, dt: number) {
        const ps = this._particleSystem;
        const gravity = ps && ps.gravityModifier;
        const particles = this._particles;
        if (!gravity || !particles || !particles.data || ps.simulationSpace !== 1 || !gravity.isZero || gravity.isZero()) return updateParticles.call(this, dt);
        for (let i = 0; i < particles.length; i++) {
            const p = particles.data[i];
            p.velocity.y -= gravity.evaluate(1 - (p.remainingLifetime - dt) / p.startLifetime, (p.randomSeed % 233280) / 233280) * 9.8 * dt;
        }
        ps.gravityModifier = NO_GRAVITY;
        try { return updateParticles.call(this, dt); } finally { ps.gravityModifier = gravity; }
    };
    const onLoad = proto.onLoad;
    proto.onLoad = function (this: any, ...args: any[]) {
        // Creator 2.4 accumulated the single speed curve on X. Its horizontal and
        // vertical shaders only read Z, so they kept the initial facing angle.
        // Configure this before renderer.onInit selects the shader variant.
        const rotation = this._rotationOvertimeModule;
        if (rotation?.enable && !rotation.separateAxes && this.renderer && !this.renderer.useGPU
            && !this.node?.components?.some((component: any) => component.legacyParticleRotationAxis === 'z')) {
            const mode = this.renderer.renderMode;
            if (mode === 0 || mode === 4) { // billboard or mesh
                const Curve = rotation.z.constructor;
                rotation.x = rotation.z;
                rotation.y = new Curve();
                rotation.z = new Curve();
                rotation.separateAxes = true;
            } else if (mode === 2 || mode === 3) {
                rotation.enable = false;
            }
        }
        const result = onLoad.apply(this, args);
        patch(this._limitVelocityOvertimeModule, 'animate', keepVelocity);
        patch(this._velocityOvertimeModule, 'animate', correlatedVelocity);
        patch(this._forceOvertimeModule, 'animate', followSpace);
        patch(this.processor, 'updateParticles', localGravity);
        return result;
    };
    // The 2.x default techniques of builtin-3d-particle (opaque-add, opaque-alpha-blend...) drew in the opaque
    // stage: in node order, before everything transparent. 3.x sorts by depth, so the glow of an explosion went
    // below its smoke. Systems enabled together (one effect) or later (added last) get rising priorities.
    const DRAW_ORDER_BASE = -0x40000000;
    let drawOrder = 0;
    const onEnable = proto.onEnable;
    if (typeof onEnable === 'function') proto.onEnable = function (this: any, ...args: any[]) {
        const result = onEnable.apply(this, args);
        if (!this.priority || this.priority === this.__legacyDrawOrder) this.priority = this.__legacyDrawOrder = DRAW_ORDER_BASE + ++drawOrder;
        // 3.8 keeps the priority of a particle system on the component: its models never get it.
        for (const model of [this.processor?.model, this._trailModule?.getModel?.()]) if (model) model.priority = this.priority;
        return result;
    };
})();

// 2.x rigidBody.active toggled the box2d body.
(() => {
    const proto = RigidBody2D && (RigidBody2D.prototype as any);
    if (!proto || 'active' in proto) return;
    Object.defineProperty(proto, 'active', {
        configurable: true,
        get(this: any) { const body = this.impl && this.impl.impl; return body ? !!body.IsEnabled?.() || !!body.IsActive?.() : this.enabledInHierarchy; },
        set(this: any, value: boolean) { const body = this.impl && this.impl.impl; if (body) (body.SetEnabled || body.SetActive).call(body, !!value); },
    });
})();

// In 2.x the scheduler scaled actions, animation and physics, but the director
// passed the unscaled delta to Component.update and lateUpdate. In 3.x those
// managers are separate director systems, so scale their callbacks individually.
// A common 2.x slow-motion trick replaced `director.calculateDeltaTime(now)` (it set
// `this._deltaTime`, scaled); 3.x never calls it, so its scale is applied to the tick too.
(() => {
    const proto = Director && (Director.prototype as any);
    if (!proto) return;
    if (proto.__legacyTimeScalePatched) return;
    const tick = proto.tick;
    const patchedSystems = new WeakSet<System>();
    const scaleSystem = (director: Director, id: string, callback: 'update' | 'postUpdate') => {
        const system = director.getSystem(id);
        if (!system || patchedSystems.has(system)) return;
        const original = system[callback];
        system[callback] = function (dt: number) {
            return original.call(this, dt * director.getScheduler().getTimeScale());
        };
        patchedSystems.add(system);
    };
    const initialized = new WeakSet<Director>();
    const customDeltaScale = (director: any, dt: number) => {
        const now = performance.now();
        const last = director.__legacyLastUpdate;
        director.__legacyLastUpdate = now;
        const custom = Object.prototype.hasOwnProperty.call(director, 'calculateDeltaTime') ? director.calculateDeltaTime : null;
        if (typeof custom !== 'function' || last === undefined) return 1;
        const raw = (now - last) / 1000;
        const state = { _lastUpdate: last, _deltaTime: raw };
        try { custom.call(state, now); } catch (e) { return 1; }
        const scale = raw > 0 ? state._deltaTime / raw : 1;
        return Number.isFinite(scale) && scale >= 0 ? scale : 1;
    };
    proto.tick = function (this: Director, dt: number) {
        if (!initialized.has(this)) {
            scaleSystem(this, 'animation', 'update');
            scaleSystem(this, 'TWEEN', 'update');
            scaleSystem(this, 'PHYSICS', 'postUpdate');
            scaleSystem(this, 'PHYSICS_2D', 'postUpdate');
            initialized.add(this);
        }
        return tick.call(this, dt * customDeltaScale(this, dt));
    };
    proto.__legacyTimeScalePatched = true;
})();

// 2.x event names written as strings: node.on('touchstart'), node.off('mouseup'), node.emit('touchend').
// 3.x renamed them ('touch-start'...) and an unknown name registers a listener that never fires.
/** Events 3.x itself listens to on nodes: their arguments stay as they are. */
const SYSTEM_EVENTS = /^(?:touch|mouse|key)|-changed(?:-|$)|^child-|^component-|^node-|^scene-|^(?:devicemotion|active-)/;
/**
 * Creator 1.x node.emit(type, detail) called listeners with an EventCustom: `event.detail`,
 * `event.target`. An object detail also answers for its own members (2.x style handlers).
 */
function legacyCustomEvent (target: any, type: string, detail: any): any {
    const event: any = detail && typeof detail === 'object' ? Object.create(detail) : {};
    const define = (name: string, value: any) => Object.defineProperty(event, name, { configurable: true, writable: true, value });
    define('type', type);
    define('target', target);
    define('currentTarget', target);
    define('detail', detail);
    define('getUserData', () => event.detail);
    define('setUserData', (data: any) => { event.detail = data; });
    define('stopPropagation', () => { /* custom events of emit() never bubbled */ });
    return event;
}
const LEGACY_EVENT_NAMES: { [name: string]: string } = {
    touchstart: 'touch-start', touchmove: 'touch-move', touchend: 'touch-end', touchcancel: 'touch-cancel',
    mousedown: 'mouse-down', mousemove: 'mouse-move', mouseup: 'mouse-up', mouseenter: 'mouse-enter', mouseleave: 'mouse-leave',
    mousewheel: 'mouse-wheel', 'position-changed': 'transform-changed', 'rotation-changed': 'transform-changed', 'scale-changed': 'transform-changed',
};
(() => {
    for (const proto of [Node && (Node.prototype as any), input && Object.getPrototypeOf(input)]) {
        if (!proto || proto.__legacyEventNamesPatched) continue;
        for (const name of ['on', 'once', 'off', 'emit', 'hasEventListener']) {
            const original = proto[name];
            if (typeof original !== 'function') continue;
            proto[name] = function (this: any, type: any, ...rest: any[]) {
                // A destroyed 3.x node has no event processor: 2.x cleanup code (off in onDestroy) went on.
                if (this instanceof Node && (this as any)._eventProcessor === null) return name === 'hasEventListener' ? false : undefined;
                const mapped = typeof type === 'string' && Object.prototype.hasOwnProperty.call(LEGACY_EVENT_NAMES, type) ? LEGACY_EVENT_NAMES[type] : type;
                if (name === 'emit' && (game as any).__legacyCreator1 && this instanceof Node && rest.length < 2 && !SYSTEM_EVENTS.test(mapped)) {
                    return original.call(this, mapped, legacyCustomEvent(this, mapped, rest[0]));
                }
                return original.call(this, mapped, ...rest);
            };
        }
        proto.__legacyEventNamesPatched = true;
    }
})();

// 2.x removed every listener a component registered on other emitters (node.on / systemEvent
// / director / game with `target = this`) when the component was destroyed; 3.x keeps them,
// so callbacks keep firing on destroyed components.
(() => {
    const componentProto = Component.prototype as any;
    if (componentProto.__legacyListenerCleanup) return;
    const record = (emitter: any, type: any, callback: any, target: any, capture: any) => {
        if (!(target instanceof Component) || typeof callback !== 'function') return;
        const list = (target as any).__legacyListeners || ((target as any).__legacyListeners = []);
        list.push([emitter, type, callback, capture]);
    };
    const wrap = (proto: any, name: string) => {
        const original = proto && proto[name];
        if (!original || original.__legacyWrapped) return;
        const wrapped = function (this: any, type: any, callback: any, target?: any, ...rest: any[]) {
            record(this, type, callback, target, this instanceof Node ? rest[0] : undefined);
            return original.call(this, type, callback, target, ...rest);
        };
        (wrapped as any).__legacyWrapped = true;
        proto[name] = wrapped;
    };
    for (const proto of [Node.prototype, EventTarget.prototype, Object.getPrototypeOf(input)]) {
        wrap(proto, 'on');
        wrap(proto, 'once');
    }
    const preDestroy = componentProto._onPreDestroy;
    componentProto._onPreDestroy = function (this: any) {
        const list = this.__legacyListeners;
        if (list) {
            this.__legacyListeners = null;
            for (const [emitter, type, callback, capture] of list) {
                try {
                    if (emitter instanceof Node) emitter.off(type, callback, this, capture);
                    else emitter.off(type, callback, this);
                } catch (e) { /* emitter already destroyed */ }
            }
        }
        return preDestroy.call(this);
    };
    componentProto.__legacyListenerCleanup = true;
})();

// 3.x sorts UI roots (RenderRoot2D / Canvas) only when they are enabled; 2.x drew them in
// sibling order, so re-sort after a sibling change.
(() => {
    const proto = Node && (Node.prototype as any);
    if (!proto) return;
    if (proto.__legacyScreenSortPatched) return;
    const setSiblingIndex = proto.setSiblingIndex;
    proto.setSiblingIndex = function (this: Node, index: number) {
        const result = setSiblingIndex.call(this, index);
        if (this.getComponent(RenderRoot2D)) {
            const batcher = (director.root as any)?.batcher2D;
            batcher?.sortScreens?.();
        }
        return result;
    };
    proto.__legacyScreenSortPatched = true;
})();

// Director methods 3.x replaced with getters that log "has been removed" on every read, even in
// feature checks (`if (cc.director.setClearColor)`).
(() => {
    const proto = Director && (Director.prototype as any);
    if (!proto || proto.__legacyDirectorPatched) return;
    const define = (name: string, value: any) => {
        const own = Object.getOwnPropertyDescriptor(proto, name);
        Object.defineProperty(own && !own.configurable ? director : proto, name, { configurable: true, writable: true, value });
    };
    define('setClearColor', (color: Color) => {
        for (const canvas of director.getScene()?.getComponentsInChildren(Canvas) || []) if (canvas.cameraComponent) canvas.cameraComponent.clearColor = color;
    });
    define('getAnimationInterval', () => 1 / (Number(game.frameRate) || 60));
    define('setAnimationInterval', (seconds: number) => { game.frameRate = Math.round(1 / seconds); });
    define('getRunningScene', () => director.getScene());
    for (const name of ['loadScene', 'preloadScene']) {
        const method = proto[name];
        if (typeof method !== 'function') continue;
        define(name, function (this: Director, scene: string, ...args: any[]) {
            const path = typeof scene === 'string' ? scene.replace(/\.fire$/, '.scene') : scene;
            return method.call(this, path, ...args);
        });
    }
    proto.__legacyDirectorPatched = true;
})();

// 2.x Toggle only emitted toggle/checkEvents on a user click (cc.Toggle._triggerEventInScript_*
// flags off by default); 3.x also emits when scripts or a ToggleContainer set isChecked, which
// runs UI handlers during scene setup.
(() => {
    const proto = Toggle && (Toggle.prototype as any);
    if (!proto) return;
    if (proto.__legacyToggleEventsPatched) return;
    const desc = Object.getOwnPropertyDescriptor(proto, 'isChecked');
    if (!desc || !desc.get || !desc.configurable) return;
    Object.defineProperty(proto, 'isChecked', {
        configurable: true,
        enumerable: desc.enumerable,
        get: desc.get,
        set(this: any, value: boolean) { this._set(value, this.__legacyUserToggle === true); },
    });
    proto._internalToggle = function (this: any) {
        this.__legacyUserToggle = true;
        try { this._set(!this.isChecked, true); } finally { this.__legacyUserToggle = false; }
    };
    proto.__legacyToggleEventsPatched = true;
})();

// 2.x premultiplied the color (with cascaded opacity) of renderers blending with src = ONE,
// the blend paired with premultiplied-alpha textures; 3.x writes straight vertex color, so
// fading glows and trails turned additive instead of fading out. 2.x particles kept straight
// particle colors, so ParticleSystem2D is left alone.
(() => {
    const Batcher2D = (cclegacy as any).internal?.Batcher2D;
    const proto = Batcher2D && Batcher2D.prototype;
    if (!proto || typeof proto._handleUIRenderer !== 'function' || proto.__legacyPremultiplyPatched) return;
    const handle = proto._handleUIRenderer;
    proto._handleUIRenderer = function (this: any, render: any, finalOpacity: number, opacityDirty: boolean) {
        handle.call(this, render, finalOpacity, opacityDirty);
        if (!render || render._srcBlendFactor !== gfx.BlendFactor.ONE || (ParticleSystem2D && render instanceof ParticleSystem2D)) return;
        const renderData = render.renderData;
        // fill color type COLOR: one color for every vertex (VERTEX renderers own their colors)
        if (!renderData || !renderData.chunk || !(renderData.vertexCount > 0) || render.getFillColorType() !== 0) return;
        const color: Color = render.color;
        const k = finalOpacity / 255;
        const r = color.r * k, g = color.g * k, b = color.b * k;
        const vb: Float32Array = renderData.chunk.vb;
        const stride: number = renderData.floatStride;
        let offset = 0;
        for (const attr of renderData.vertexFormat as gfx.Attribute[]) {
            const info = gfx.FormatInfos[attr.format];
            if (info.hasAlpha) {
                let changed = false;
                if (info.size / info.count === 4) {
                    for (let i = offset; i < vb.length; i += stride) {
                        if (vb[i] !== r || vb[i + 1] !== g || vb[i + 2] !== b) {
                            vb[i] = r; vb[i + 1] = g; vb[i + 2] = b;
                            changed = true;
                        }
                    }
                } else if (info.size / info.count === 1) {
                    const u32 = new Uint32Array(vb.buffer, vb.byteOffset, vb.length);
                    const rgb = (Math.round(r * 255) | (Math.round(g * 255) << 8) | (Math.round(b * 255) << 16)) >>> 0;
                    for (let i = offset; i < u32.length; i += stride) {
                        const value = ((u32[i] & 0xff000000) | rgb) >>> 0;
                        if (u32[i] !== value) { u32[i] = value; changed = true; }
                    }
                }
                if (changed) renderData.getMeshBuffer()?.setDirty();
                return;
            }
            offset += info.size >> 2;
        }
    };
    proto.__legacyPremultiplyPatched = true;
})();

// 2.x animation.stop(name) / pause(name) / resume(name) acted on that clip's state only;
// 3.x takes no clip name and stops / pauses / resumes every state.
(() => {
    const proto = Animation && (Animation.prototype as any);
    if (!proto) return;
    if (proto.__legacyStateControlPatched) return;
    for (const method of ['stop', 'pause', 'resume']) {
        const original = proto[method];
        if (typeof original !== 'function') continue;
        proto[method] = function (this: Animation, name?: string) {
            if (typeof name === 'string') {
                const state: any = this.getState(name);
                if (state) state[method]();
                return;
            }
            return original.call(this);
        };
    }
    proto.__legacyStateControlPatched = true;
})();

declare module 'cc' {
    interface Game {
        /** @deprecated 2.x collision group names in serialization order. */
        readonly groupList: string[];
        /** @deprecated 2.x: use Game.EVENT_HIDE */
        readonly EVENT_HIDE: string;
        /** @deprecated 2.x: use Game.EVENT_SHOW */
        readonly EVENT_SHOW: string;
    }
    interface AudioSource {
        /** @deprecated 2.x: use playing */
        readonly isPlaying: boolean;
        /** @deprecated 2.x: use duration */
        getDuration(): number;
        /** @deprecated 2.x: use currentTime */
        getCurrentTime(): number;
        /** @deprecated 2.x: use currentTime */
        setCurrentTime(time: number): number;
        /** @deprecated 2.x: use volume */
        getVolume(): number;
        /** @deprecated 2.x: use volume */
        setVolume(volume: number): void;
        /** @deprecated 2.x: use loop */
        getLoop(): boolean;
        /** @deprecated 2.x: use loop */
        setLoop(loop: boolean): void;
        /** @deprecated 2.x: use currentTime = 0 */
        rewind(): void;
        /** @deprecated 2.x: use play() on a paused source */
        resume(): void;
        /** @deprecated 2.x: use volume = 0 */
        mute: boolean;
    }
    interface Label {
        /** @deprecated 2.x: use isBold */
        enableBold: boolean;
        /** @deprecated 2.x: use isItalic */
        enableItalics: boolean;
        /** @deprecated 2.x: use isUnderline */
        enableUnderline: boolean;
    }
    interface Canvas {
        /** @deprecated 2.x: use view.getDesignResolutionSize() */
        designResolution: Size;
        /** @deprecated 2.x: use view.setDesignResolutionSize() with a resolution policy */
        fitWidth: boolean;
        /** @deprecated 2.x: use view.setDesignResolutionSize() with a resolution policy */
        fitHeight: boolean;
    }
    interface Event {
        /** Payload on bubbling events created by migrated Creator 2 scripts. */
        detail?: any;
        /** @deprecated 2.x: use propagationStopped = true */
        stopPropagation(): void;
        /** @deprecated 2.x: use propagationImmediateStopped = true */
        stopPropagationImmediate(): void;
    }
    interface Director {
        /** @deprecated 2.x hook (never called by 3.x): a replacement scaling this._deltaTime scales the tick */
        calculateDeltaTime?: (now?: number) => void;
    }
}

// 2.x exposes the event and renderer constants on the game instance.
(() => {
    for (const key of Object.keys(Game)) {
        if (/^(EVENT_|RENDER_TYPE_)/.test(key)) defineOn(game, key, (Game as any)[key]);
    }
    const renderType = Object.getOwnPropertyDescriptor(game, 'renderType');
    if (renderType && (!renderType.configurable || renderType.get)) return;
    let renderer = game.renderType;
    Object.defineProperty(game, 'renderType', {
        configurable: true,
        enumerable: renderType?.enumerable ?? true,
        get() {
            if (renderer >= 0) return renderer;
            if (sys.isNative) return Game.RENDER_TYPE_OPENGL;
            const api = director.root?.device?.gfxAPI;
            return api === gfx.API.WEBGL || api === gfx.API.WEBGL2 ? Game.RENDER_TYPE_WEBGL : renderer;
        },
        set(value: number) { renderer = value; },
    });
})();

// 2.x cc.AudioSource API (isPlaying, getDuration, getCurrentTime, setCurrentTime, resume, mute,
// rewind, getVolume/setVolume, getLoop/setLoop) -> 3.x properties.
(() => {
    const proto = AudioSource && (AudioSource.prototype as any);
    if (!proto) return;
    defineAccessor(proto, 'isPlaying', (self) => self.playing);
    defineOn(proto, 'getDuration', function (this: AudioSource) { return this.duration; });
    defineOn(proto, 'getCurrentTime', function (this: AudioSource) { return this.currentTime; });
    defineOn(proto, 'setCurrentTime', function (this: AudioSource, time: number) { this.currentTime = time; return time; });
    defineOn(proto, 'getVolume', function (this: AudioSource) { return this.volume; });
    defineOn(proto, 'setVolume', function (this: AudioSource, volume: number) { this.volume = volume; });
    defineOn(proto, 'getLoop', function (this: AudioSource) { return this.loop; });
    defineOn(proto, 'setLoop', function (this: AudioSource, loop: boolean) { this.loop = loop; });
    defineOn(proto, 'rewind', function (this: AudioSource) { this.currentTime = 0; });
    // 2.x resume() only continued a paused source.
    defineOn(proto, 'resume', function (this: any) { if (this.state === AudioSource.AudioState.PAUSED) this.play(); });
    // 2.x mute kept the volume; 3.x has no mute: remember the volume and play silently.
    defineAccessor(proto, 'mute', (self) => !!self.__legacyMuted, (self, value) => {
        value = !!value;
        if (value === !!self.__legacyMuted) return;
        if (value) { self.__legacyVolume = self.volume; self.volume = 0; } else { self.volume = self.__legacyVolume ?? 1; }
        self.__legacyMuted = value;
    });
})();

// A 2.x label knew its text size as soon as it was enabled; 3.x measures after the widgets of the frame were
// placed, so a label with a top or bottom Widget kept the place of the size stored in the file.
(() => {
    const proto: any = Label && Label.prototype;
    if (!proto || typeof proto.onEnable !== 'function' || proto.__legacyMeasuredOnEnable) return;
    const onEnable = proto.onEnable;
    proto.onEnable = function (this: any) {
        onEnable.call(this);
        const grows = this.overflow === Label.Overflow.NONE || this.overflow === Label.Overflow.RESIZE_HEIGHT;
        if (grows && this.string && !(this.font instanceof BitmapFont) && this.node.name !== 'RICHTEXT_CHILD') this.updateRenderData(true);
    };
    proto.__legacyMeasuredOnEnable = true;
})();

// 2.x Label.enableBold / enableItalics / enableUnderline -> 3.x isBold / isItalic / isUnderline.
(() => {
    const proto = Label && (Label.prototype as any);
    if (!proto) return;
    for (const [legacy, current] of [['enableBold', 'isBold'], ['enableItalics', 'isItalic'], ['enableItalic', 'isItalic'], ['enableUnderline', 'isUnderline']]) {
        defineAccessor(proto, legacy, (self) => self[current], (self, value) => { self[current] = value; });
    }
})();

// 2.x Canvas.designResolution -> the project design resolution (view) in 3.x.
defineAccessor(Canvas.prototype, 'designResolution', () => view.getDesignResolutionSize(),
    (_self, value: Size) => view.setDesignResolutionSize(value.width, value.height, view.getResolutionPolicy()));

// 2.x Canvas.fitWidth / fitHeight picked the resolution policy (both: SHOW_ALL, one: FIXED_*,
// none: NO_BORDER) and games switch them at runtime for the device ratio; 3.x Canvas has no
// such fields, so the writes did nothing.
(() => {
    const RP: any = ResolutionPolicy;
    if (!RP || !Canvas) return;
    const current = () => {
        const v: any = view;
        const policy = view.getResolutionPolicy();
        if (policy === v._rpShowAll) return { w: true, h: true };
        if (policy === v._rpFixedWidth) return { w: true, h: false };
        if (policy === v._rpNoBorder) return { w: false, h: false };
        return { w: false, h: true };
    };
    const apply = (w: boolean, h: boolean) => {
        const size = view.getDesignResolutionSize();
        const policy = w && h ? RP.SHOW_ALL : w ? RP.FIXED_WIDTH : h ? RP.FIXED_HEIGHT : RP.NO_BORDER;
        view.setDesignResolutionSize(size.width, size.height, policy);
    };
    defineAccessor(Canvas.prototype, 'fitWidth', () => current().w, (_self, value: boolean) => apply(!!value, current().h));
    defineAccessor(Canvas.prototype, 'fitHeight', () => current().h, (_self, value: boolean) => apply(current().w, !!value));
})();

// 2.x Event.stopPropagation() / stopPropagationImmediate() -> 3.x propagationStopped flags.
(() => {
    const proto = Event && (Event.prototype as any);
    if (!proto) return;
    defineOn(proto, 'stopPropagation', function (this: any) { this.propagationStopped = true; });
    defineOn(proto, 'stopPropagationImmediate', function (this: any) { this.propagationImmediateStopped = true; });
})();

// 2.x resources.load('ui/icon', SpriteFrame) addressed the image; 3.x addresses its sub-asset
// ('ui/icon/spriteFrame', '.../texture'), otherwise "Bundle resources doesn't contain ui/icon".
(() => {
    const proto = AssetManager && AssetManager.Bundle && (AssetManager.Bundle.prototype as any);
    if (!proto || proto.__legacySubAssetPaths) return;
    // A model file (.fbx, .gltf) was a Prefab in 2.x; in 3.x it holds one, named after the file.
    const suffixOf = (type: any, p: any) => (type === SpriteFrame ? 'spriteFrame' : type === Texture2D ? 'texture' : type === Prefab && typeof p === 'string' ? p.split('/').pop() : null);
    // 2.x also accepted the file extension ('Flag/en.png').
    const known = (bundle: any, p: string, type: any) => {
        const suffix = suffixOf(type, p);
        return !!(bundle.getInfoWithPath(p, type) || (suffix && bundle.getInfoWithPath(`${p}/${suffix}`, type)));
    };
    const bare = (bundle: any, p: any, type: any) => {
        const ext = typeof p === 'string' ? /\.[a-z0-9]+$/i.exec(p) : null;
        if (!ext) return p;
        const of = typeof type === 'function' && type.prototype instanceof Asset ? type : undefined;
        return !known(bundle, p, of) && known(bundle, p.slice(0, -ext[0].length), of) ? p.slice(0, -ext[0].length) : p;
    };
    const fix = (bundle: any, input: any, type: any) => {
        const paths = Array.isArray(input) ? input.map((p) => bare(bundle, p, type)) : bare(bundle, input, type);
        const one = (p: any) => {
            const suffix = suffixOf(type, p);
            return suffix && typeof p === 'string' && !bundle.getInfoWithPath(p, type) && bundle.getInfoWithPath(`${p}/${suffix}`, type) ? `${p}/${suffix}` : p;
        };
        return Array.isArray(paths) ? paths.map(one) : one(paths);
    };
    for (const name of ['load', 'preload']) {
        const original = proto[name];
        if (typeof original !== 'function') continue;
        proto[name] = function (this: any, paths: any, type?: any, ...rest: any[]) {
            return original.call(this, fix(this, paths, type), type, ...rest);
        };
    }
    const get = proto.get;
    if (typeof get === 'function') proto.get = function (this: any, path: any, type?: any) { return get.call(this, fix(this, path, type), type); };
    proto.__legacySubAssetPaths = true;
})();

// 2.x cc.CollisionManager / cc.Contact (the non-physics collision system). 3.x runs those
// colliders on the builtin 2D physics; these classes stay so games that subclass the manager
// (`class M extends cc.CollisionManager`, installed as `cc.director._collisionManager`) still
// load: legacy-collision-compat routes contacts through the installed manager's _doCollide.
(() => {
    const legacy: any = cclegacy;
    if (!legacy || legacy.CollisionManager) return;
    class LegacyContact {
        static CollisionType = { None: 0, CollisionEnter: 1, CollisionStay: 2, CollisionExit: 3 };
        collider1: any;
        collider2: any;
        touching = false;
        constructor (collider1?: any, collider2?: any) { this.collider1 = collider1; this.collider2 = collider2; }
        updateState () { return LegacyContact.CollisionType.None; }
        test () { return false; }
    }
    class LegacyCollisionManager {
        // The tool maps 2.x getCollisionManager() to PhysicsSystem2D.instance (which now runs these
        // colliders), so the game enables that one: a game-installed manager follows its state.
        get enabled () { return !!(PhysicsSystem2D && PhysicsSystem2D.instance && PhysicsSystem2D.instance.enable); }
        set enabled (value: boolean) { if (PhysicsSystem2D && PhysicsSystem2D.instance) PhysicsSystem2D.instance.enable = !!value; }
        enabledDrawBoundingBox = false;
        _colliders: any[] = [];
        _contacts: any[] = [];
        // 2.x scheduled the manager with scheduleUpdate(); 3.x requires an id on plain targets.
        constructor () { const S: any = Scheduler; if (S && S.enableForTarget) S.enableForTarget(this); }
        get enabledDebugDraw () { return !!(PhysicsSystem2D && PhysicsSystem2D.instance && PhysicsSystem2D.instance.debugDrawFlags); }
        set enabledDebugDraw (value: boolean) { if (PhysicsSystem2D && PhysicsSystem2D.instance) PhysicsSystem2D.instance.debugDrawFlags = value ? 1 : 0; }
        update (_dt?: number) { /* contacts come from 3.x 2D physics */ }
        addCollider (_collider: any) { /* registered by 3.x physics */ }
        removeCollider (_collider: any) { /* registered by 3.x physics */ }
        initCollider (_collider: any) { }
        updateCollider (_collider: any) { }
        shouldCollide (_a: any, _b: any) { return true; }
        onNodeGroupChanged () { }
        drawColliders () { }
        // Stock 2.x dispatch: onCollisionXxx(other, self) on every component of each node.
        _doCollide (collisionType: number, contact: any) {
            const name = collisionType === 1 ? 'onCollisionEnter' : collisionType === 2 ? 'onCollisionStay' : collisionType === 3 ? 'onCollisionExit' : null;
            if (!name) return;
            const call = (self: any, other: any) => {
                for (const comp of (self.node && self.node.components) || []) if (typeof comp[name] === 'function') comp[name](other, self);
            };
            call(contact.collider1, contact.collider2);
            call(contact.collider2, contact.collider1);
        }
    }
    legacy.Contact = LegacyContact;
    legacy.CollisionManager = LegacyCollisionManager;
})();

// 2.x main.js hid the DOM splash (#splash) once the first scene ran; the page templates keep
// that markup (game scripts style it), so hide it the same way.
(() => {
    if (typeof document === 'undefined' || !director || !Director) return;
    director.once(Director.EVENT_AFTER_SCENE_LAUNCH, () => {
        const splash = document.getElementById('splash');
        if (splash) splash.style.display = 'none';
    });
})();

/** 2.x cc.game._sceneInfos (3.x warns on every read): the scenes of the main bundle. */
export function legacySceneInfos(): any[] {
    const scenes: any[] = [];
    const main: any = assetManager && assetManager.main;
    if (main?.config?.scenes) {
        main.config.scenes.forEach((info: any) => {
            scenes.push({ ...info, url: info.url.replace(/\.scene$/, '.fire') });
        });
    }
    return scenes;
}

/** 2.x cc.sys.capabilities (3.x warns on every read): built from sys.hasFeature(). */
export function legacyCapabilities(): Record<string, boolean> {
    const F: any = sys && (sys as any).Feature;
    const has = (key: string) => !!(F && F[key] !== undefined && sys.hasFeature(F[key]));
    return {
        canvas: true,
        opengl: has('WEBGL'),
        webp: has('WEBP'),
        touches: has('INPUT_TOUCH'),
        mouse: has('EVENT_MOUSE'),
        keyboard: has('EVENT_KEYBOARD'),
        accelerometer: has('EVENT_ACCELEROMETER'),
    };
}

// 2.x cc.sys.__audioSupport (private, used by games to resume the WebAudio context after
// the first touch). 3.x keeps its context internal and resumes it itself: report a
// running context so such code is a no-op instead of throwing.
interface LegacyAudioSupport {
    ONLY_ONE: boolean;
    WEB_AUDIO: boolean;
    DELAY_CREATE_CTX: boolean;
    context: Pick<AudioContext, 'state' | 'resume' | 'suspend'>;
    format: string[];
}

const fallbackAudioSupport: LegacyAudioSupport = {
    ONLY_ONE: false,
    WEB_AUDIO: true,
    DELAY_CREATE_CTX: false,
    context: { state: 'running', resume: () => Promise.resolve(), suspend: () => Promise.resolve() },
    format: ['.mp3', '.ogg', '.wav', '.m4a'],
};
const legacyAudioSys = sys as typeof sys & { readonly __audioSupport?: LegacyAudioSupport };

export function legacyAudioSupport(): LegacyAudioSupport {
    return legacyAudioSys?.__audioSupport ?? fallbackAudioSupport;
}

(() => {
    if (!legacyAudioSys || legacyAudioSys.__audioSupport) return;
    try {
        Object.defineProperty(sys, '__audioSupport', {
            configurable: true,
            enumerable: false,
            value: fallbackAudioSupport,
        });
    } catch (e) { /* sealed sys: leave it */ }
})();

// 2.x node._touchListener.setSwallowTouches(false) let a touch reach the nodes below too.
// 3.x stops at the first node unless the event has preventSwallow: emulate the private
// listener object and mark that node's touch events as not swallowed.
(() => {
    const proto: any = Node.prototype;
    if ('_touchListener' in proto) return;
    const TYPES = ['touch-start', 'touch-move', 'touch-end', 'touch-cancel'];
    Object.defineProperty(proto, '_touchListener', {
        configurable: true,
        enumerable: false,
        get(this: any) {
            if (this.__legacyTouchListener) return this.__legacyTouchListener;
            const node = this;
            const listener: any = {
                swallowTouches: true,
                isSwallowTouches () { return this.swallowTouches; },
                setSwallowTouches (flag: boolean) {
                    this.swallowTouches = !!flag;
                    if (!this.swallowTouches && !this.marking) {
                        this.marking = (event: any) => { if (!listener.swallowTouches && event) event.preventSwallow = true; };
                        for (const type of TYPES) node.on(type, this.marking, node, true);
                    }
                },
            };
            this.__legacyTouchListener = listener;
            return listener;
        },
    });
})();

// 2.x cc.* helpers that 3.x dropped, for code reaching them through the cc global (the tool
// leaves unknown cc members on `globalThis.cc`): random0To1, randomMinus1To1, pDistance,
// hexToColor/colorToHex, Intersection, eventManager.setEnabled (pause all input).
(() => {
    const legacy: any = cclegacy;
    if (!legacy) return;
    const define = (name: string, value: any) => { if (legacy[name] === undefined && value !== undefined) legacy[name] = value; };
    // Games queried box2d directly where 1.x had no working testAABB():
    //   cc.director.getPhysicsManager()._world.QueryAABB(new cc.PhysicsAABBQueryCallback(), new b2.AABB())
    const PTM = 32;
    define('PhysicsManager', { PTM_RATIO: PTM });
    define('PhysicsAABBQueryCallback', class {
        _fixtures: any[] = [];
        _point: any = null;
        init (point?: any) { this._point = point || null; this._fixtures.length = 0; }
        getFixtures () { return this._fixtures; }
        getFixture () { return this._fixtures[0] || null; }
    });
    const scope: any = globalThis;
    if (scope.b2 === undefined) scope.b2 = { Vec2, AABB: class { lowerBound = new Vec2(); upperBound = new Vec2(); } };
    const system: any = PhysicsSystem2D && PhysicsSystem2D.prototype;
    if (system && !('_world' in system)) {
        Object.defineProperty(system, '_world', {
            configurable: true,
            get (this: any) {
                return {
                    QueryAABB: (callback: any, box: any) => {
                        const { lowerBound: lo, upperBound: hi } = box;
                        const rect = new Rect(lo.x * PTM, lo.y * PTM, (hi.x - lo.x) * PTM, (hi.y - lo.y) * PTM);
                        callback._fixtures.push(...this.testAABB(rect).filter(isPhysicsCollider).map((collider: any) => ({ collider })));
                    },
                };
            },
        });
    }
    const colliderProto: any = Collider2D && Collider2D.prototype;
    if (colliderProto && !colliderProto.getAABB) colliderProto.getAABB = function (this: any) { return this.worldAABB; };
    // cc.affineTransform*: {a, b, c, d, tx, ty} matrices.
    const affine = (a: number, b: number, c: number, d: number, tx: number, ty: number) => ({ a, b, c, d, tx, ty });
    // (point, transform) or (x, y, transform)
    const applyPoint = (p: any, t: any, m?: any) => {
        const x = m ? p : p.x, y = m ? t : p.y, k = m || t;
        return new Vec2(k.a * x + k.c * y + k.tx, k.b * x + k.d * y + k.ty);
    };
    define('affineTransformMake', affine);
    define('affineTransformMakeIdentity', () => affine(1, 0, 0, 1, 0, 0));
    define('affineTransformIdentity', () => affine(1, 0, 0, 1, 0, 0));
    define('affineTransformClone', (t: any) => affine(t.a, t.b, t.c, t.d, t.tx, t.ty));
    define('affineTransformTranslate', (t: any, x: number, y: number) => affine(t.a, t.b, t.c, t.d, t.tx + t.a * x + t.c * y, t.ty + t.b * x + t.d * y));
    define('affineTransformScale', (t: any, x: number, y: number) => affine(t.a * x, t.b * x, t.c * y, t.d * y, t.tx, t.ty));
    define('affineTransformRotate', (t: any, r: number) => {
        const s = Math.sin(r), c = Math.cos(r);
        return affine(t.a * c + t.c * s, t.b * c + t.d * s, t.c * c - t.a * s, t.d * c - t.b * s, t.tx, t.ty);
    });
    define('affineTransformConcat', (l: any, r: any) => affine(l.a * r.a + l.b * r.c, l.a * r.b + l.b * r.d, l.c * r.a + l.d * r.c, l.c * r.b + l.d * r.d,
        l.tx * r.a + l.ty * r.c + r.tx, l.tx * r.b + l.ty * r.d + r.ty));
    define('affineTransformInvert', (t: any) => {
        const k = 1 / (t.a * t.d - t.b * t.c);
        return affine(k * t.d, -k * t.b, -k * t.c, k * t.a, k * (t.c * t.ty - t.d * t.tx), k * (t.b * t.tx - t.a * t.ty));
    });
    define('pointApplyAffineTransform', applyPoint);
    define('sizeApplyAffineTransform', (s: any, t: any) => new Size(t.a * s.width + t.c * s.height, t.b * s.width + t.d * s.height));
    define('rectApplyAffineTransform', (rect: any, t: any) => {
        const ps = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([u, v]) => applyPoint(rect.x + u * rect.width, rect.y + v * rect.height, t));
        const xs = ps.map((p) => p.x), ys = ps.map((p) => p.y);
        const x = Math.min(...xs), y = Math.min(...ys);
        return new Rect(x, y, Math.max(...xs) - x, Math.max(...ys) - y);
    });
    define('random0To1', Math.random);
    define('randomMinus1To1', legacyRandomMinus1To1);
    // cc.p* / cc.rect* / cc.size* free functions (Creator 1.x, deprecated in 2.0).
    type P = { x: number, y: number };
    const v = (x: number, y: number) => new Vec2(x, y);
    const len = (a: P) => Math.sqrt(a.x * a.x + a.y * a.y);
    const clamp = (value: number, min: number, max: number) => { if (min > max) { const t = min; min = max; max = t; } return value < min ? min : value < max ? value : max; };
    const unit = (a: P) => { const n = len(a); return n === 0 ? v(a.x, a.y) : v(a.x / n, a.y / n); };
    const angle = (a: P, b: P) => { const p = unit(a), q = unit(b); return Math.acos(clamp(p.x * q.x + p.y * q.y, -1, 1)); };
    const same = (a: P, b: P) => !!a && !!b && a.x === b.x && a.y === b.y;
    const LEGACY_FUNCTIONS: { [name: string]: any } = {
        p: (x?: any, y?: any) => (x === undefined ? v(0, 0) : y === undefined ? v(x.x, x.y) : v(x, y)),
        pNeg: (a: P) => v(-a.x, -a.y),
        pAdd: (a: P, b: P) => v(a.x + b.x, a.y + b.y),
        pSub: (a: P, b: P) => v(a.x - b.x, a.y - b.y),
        pMult: (a: P, k: number) => v(a.x * k, a.y * k),
        pMidpoint: (a: P, b: P) => v((a.x + b.x) / 2, (a.y + b.y) / 2),
        pDot: (a: P, b: P) => a.x * b.x + a.y * b.y,
        pCross: (a: P, b: P) => a.x * b.y - a.y * b.x,
        pPerp: (a: P) => v(-a.y, a.x),
        pRPerp: (a: P) => v(a.y, -a.x),
        pProject: (a: P, b: P) => { const k = (a.x * b.x + a.y * b.y) / (b.x * b.x + b.y * b.y); return v(b.x * k, b.y * k); },
        pLengthSQ: (a: P) => a.x * a.x + a.y * a.y,
        pDistanceSQ: (a: P, b: P) => (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y),
        pLength: len,
        pDistance: (a: P, b: P) => Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y)),
        pNormalize: unit,
        pForAngle: (a: number) => v(Math.cos(a), Math.sin(a)),
        pToAngle: (a: P) => Math.atan2(a.y, a.x),
        pClamp: (a: P, lo: P, hi: P) => v(clamp(a.x, lo.x, hi.x), clamp(a.y, lo.y, hi.y)),
        pFromSize: (s: any) => v(s.width, s.height),
        pCompOp: (a: P, op: any) => v(op(a.x), op(a.y)),
        pLerp: (a: P, b: P, k: number) => v(a.x * (1 - k) + b.x * k, a.y * (1 - k) + b.y * k),
        pFuzzyEqual: (a: P, b: P, d: number) => a.x - d <= b.x && b.x <= a.x + d && a.y - d <= b.y && b.y <= a.y + d,
        pCompMult: (a: P, b: P) => v(a.x * b.x, a.y * b.y),
        pAngle: angle,
        pAngleSigned: (a: P, b: P) => { const p = unit(a), q = unit(b); return Math.atan2(p.x * q.y - p.y * q.x, p.x * q.x + p.y * q.y); },
        pRotateByAngle: (a: P, pivot: P, r: number) => { const x = a.x - pivot.x, y = a.y - pivot.y, c = Math.cos(r), s = Math.sin(r); return v(x * c - y * s + pivot.x, x * s + y * c + pivot.y); },
        pSameAs: same,
        pointEqualToPoint: same,
        pZeroIn: (a: P) => { a.x = 0; a.y = 0; },
        pIn: (a: P, b: P) => { a.x = b.x; a.y = b.y; },
        pMultIn: (a: P, k: number) => { a.x *= k; a.y *= k; },
        pSubIn: (a: P, b: P) => { a.x -= b.x; a.y -= b.y; },
        pAddIn: (a: P, b: P) => { a.x += b.x; a.y += b.y; },
        pNormalizeIn: (a: P) => { const n = len(a); if (n) { a.x /= n; a.y /= n; } },
        clampf: clamp,
        rand: () => Math.random() * 0xffffff,
        degreesToRadians: (d: number) => d * Math.PI / 180,
        radiansToDegrees: (r: number) => r * 180 / Math.PI,
        rectEqualToRect: (a: any, b: any) => !!a && !!b && a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height,
        rectContainsRect: (a: any, b: any) => !!a && !!b && !(a.x >= b.x || a.y >= b.y || a.x + a.width <= b.x + b.width || a.y + a.height <= b.y + b.height),
        rectContainsPoint: (r: any, a: P) => a.x >= r.x && a.x <= r.x + r.width && a.y >= r.y && a.y <= r.y + r.height,
        rectIntersectsRect: (a: any, b: any) => !(a.x + a.width < b.x || b.x + b.width < a.x || a.y + a.height < b.y || b.y + b.height < a.y),
        rectOverlapsRect: (a: any, b: any) => !(a.x + a.width < b.x || b.x + b.width < a.x || a.y + a.height < b.y || b.y + b.height < a.y),
        rectUnion: (a: any, b: any) => { const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y); return new Rect(x, y, Math.max(a.x + a.width, b.x + b.width) - x, Math.max(a.y + a.height, b.y + b.height) - y); },
        rectIntersection: (a: any, b: any) => { const x = Math.max(a.x, b.x), y = Math.max(a.y, b.y); return new Rect(x, y, Math.min(a.x + a.width, b.x + b.width) - x, Math.min(a.y + a.height, b.y + b.height) - y); },
        rectGetMinX: (r: any) => r.x,
        rectGetMidX: (r: any) => r.x + r.width / 2,
        rectGetMaxX: (r: any) => r.x + r.width,
        rectGetMinY: (r: any) => r.y,
        rectGetMidY: (r: any) => r.y + r.height / 2,
        rectGetMaxY: (r: any) => r.y + r.height,
        sizeEqualToSize: (a: any, b: any) => !!a && !!b && a.width === b.width && a.height === b.height,
        colorEqual: (a: any, b: any) => a.r === b.r && a.g === b.g && a.b === b.b,
    };
    for (const name of Object.keys(LEGACY_FUNCTIONS)) define(name, LEGACY_FUNCTIONS[name]);
    define('info', (...args: any[]) => console.info(...args));
    define('hexToColor', (hex: string) => new Color().fromHEX(hex));
    define('colorToHex', (color: Color) => color.toHEX('#rrggbb'));
    // 2.x circles were `{ position, radius }`; 3.x takes the centre and the radius apart.
    if (Intersection2D) {
        const base: any = Intersection2D;
        const isCircle = (value: any) => !!value && value.position !== undefined && value.radius !== undefined;
        const intersection: any = {};
        for (const name of ['lineLine', 'lineRect', 'linePolygon', 'rectRect', 'rectPolygon', 'rectCircle', 'polygonPolygon', 'pointInPolygon', 'pointLineDistance']) intersection[name] = base[name];
        intersection.circleCircle = (a: any, b: any, ...rest: any[]) => (isCircle(a) ? base.circleCircle(a.position, a.radius, b.position, b.radius) : base.circleCircle(a, b, ...rest));
        intersection.polygonCircle = (polygon: any, circle: any, radius?: number) => (isCircle(circle) ? base.polygonCircle(polygon, circle.position, circle.radius) : base.polygonCircle(polygon, circle, radius));
        define('Intersection', intersection);
    }
    if (legacy.eventManager === undefined && input) {
        const target: any = input;
        let enabled = true;
        const emit = target._emitEvent;
        if (typeof emit === 'function') {
            target._emitEvent = function (this: any, event: any) { if (enabled) emit.call(this, event); };
        }
        // 2.x raw listeners (cc.eventManager.addListener({ event: TOUCH_ONE_BY_ONE, onTouchBegan... },
        // node)) got every touch on screen, in design coordinates, while their node was active.
        const uiTouch = (touch: any) => (touch ? Object.create(touch, {
            getLocation: { value: () => touch.getUILocation() },
            getLocationX: { value: () => touch.getUILocation().x },
            getLocationY: { value: () => touch.getUILocation().y },
            getPreviousLocation: { value: () => touch.getUIPreviousLocation() },
            getStartLocation: { value: () => touch.getUIStartLocation() },
            getDelta: { value: () => legacyUIDelta.call(touch) },
        }) : touch);
        const mouseTouch = (e: any) => ({
            getID: () => -1,
            getLocation: () => e.getUILocation(),
            getLocationX: () => e.getUILocation().x,
            getLocationY: () => e.getUILocation().y,
            getPreviousLocation: () => e.getUIPreviousLocation(),
            getStartLocation: () => e.getUILocation(),
            getDelta: () => legacyUIDelta.call(e),
            getLegacyUIDelta: (out?: Vec2) => legacyUIDelta.call(e, out),
            getUILocation: () => e.getUILocation(),
        });
        let lastRealTouch = 0;
        input.on('touch-start' as any, () => { lastRealTouch = Date.now(); });
        input.on('touch-end' as any, () => { lastRealTouch = Date.now(); });
        const bound = new Map<any, [string, (e: any) => void][]>();
        const ownerAlive = (owner: any) => !owner || typeof owner === 'number' || (owner.isValid !== false && (owner.activeInHierarchy !== false));
        // 3.x keeps a touch a UI node took away from the global listeners. In 2.x a raw listener came
        // in draw order: one on a node in front of the UI node (a player on the canvas) got it first.
        const rawHandlers = new Set<{ type: string, wrapped: (e: any) => void, owner: any }>();
        const pathOf = (node: any) => { const path: any[] = []; for (let n = node; n; n = n.parent) path.unshift(n); return path; };
        const inFrontOf = (owner: any, node: any) => {
            if (!owner || typeof owner !== 'object' || !node) return false;
            const a = pathOf(owner), b = pathOf(node);
            let i = 0;
            while (i < a.length && a[i] === b[i]) i++;
            if (i === b.length) return true; // the node itself or a child of it
            if (i === a.length || i === 0) return false;
            return a[i].getSiblingIndex() > b[i].getSiblingIndex();
        };
        const uiDispatcher = (target._eventDispatcherList || []).find((d: any) => d.priority > 0 && typeof d.dispatchEvent === 'function');
        if (uiDispatcher) {
            const dispatch = uiDispatcher.dispatchEvent;
            uiDispatcher.dispatchEvent = function (this: any, event: any) {
                const type = event.type;
                const pass = dispatch.call(this, event);
                // Presses go by draw order; what follows a press is gated by the listener's own state.
                const press = type === 'touch-start' || type === 'mouse-down';
                if (!pass && !event.simulate && rawHandlers.size) {
                    for (const raw of Array.from(rawHandlers)) {
                        if (raw.type === type && (!press || inFrontOf(raw.owner, event.target))) raw.wrapped(event);
                    }
                }
                return pass;
            };
        }
        const removeListener = (listener: any) => {
            const handlers = bound.get(listener);
            if (!handlers) return;
            for (const [type, fn] of handlers) input.off(type as any, fn);
            for (const raw of Array.from(rawHandlers)) if (handlers.some(([, fn]) => fn === raw.wrapped)) rawHandlers.delete(raw);
            bound.delete(listener);
        };
        legacy.eventManager = {
            setEnabled (value: boolean) { enabled = !!value; },
            isEnabled () { return enabled; },
            addListener (listener: any, owner?: any) {
                if (!listener || bound.has(listener)) return listener;
                const handlers: [string, (e: any) => void][] = [];
                const on = (type: string, fn: (e: any) => void) => {
                    const wrapped = (e: any) => {
                        if (owner && typeof owner === 'object' && owner.isValid === false) { removeListener(listener); return; }
                        if (ownerAlive(owner)) fn(e);
                    };
                    input.on(type as any, wrapped);
                    handlers.push([type, wrapped]);
                    rawHandlers.add({ type, wrapped, owner });
                };
                const claimed = new Set<number>();
                if (listener.onTouchBegan || listener.onTouchMoved || listener.onTouchEnded || listener.onTouchCancelled) {
                    on('touch-start', (e) => {
                        const id = e.getID ? e.getID() : 0;
                        const result = listener.onTouchBegan ? listener.onTouchBegan(uiTouch(e.touch), e) : true;
                        if (result !== false) claimed.add(id);
                    });
                    on('touch-move', (e) => { if (claimed.has(e.getID ? e.getID() : 0)) listener.onTouchMoved?.(uiTouch(e.touch), e); });
                    on('touch-end', (e) => { const id = e.getID ? e.getID() : 0; if (claimed.delete(id)) listener.onTouchEnded?.(uiTouch(e.touch), e); });
                    on('touch-cancel', (e) => { const id = e.getID ? e.getID() : 0; if (claimed.delete(id)) listener.onTouchCancelled?.(uiTouch(e.touch), e); });
                    // 2.x fed the left mouse button to touch listeners on desktop; 3.x input only
                    // emits mouse events there. Skip mouse events that follow a real touch.
                    const MOUSE_ID = -1;
                    let mouseDown = false;
                    const isMouseTouch = (e: any) => e && (typeof e.getButton !== 'function' || e.getButton() === 0) && Date.now() - lastRealTouch > 1000;
                    on('mouse-down', (e) => {
                        if (!isMouseTouch(e)) return;
                        mouseDown = true;
                        const result = listener.onTouchBegan ? listener.onTouchBegan(mouseTouch(e), e) : true;
                        if (result !== false) claimed.add(MOUSE_ID);
                    });
                    on('mouse-move', (e) => { if (mouseDown && claimed.has(MOUSE_ID)) listener.onTouchMoved?.(mouseTouch(e), e); });
                    on('mouse-up', (e) => {
                        if (!mouseDown) return;
                        mouseDown = false;
                        if (claimed.delete(MOUSE_ID)) listener.onTouchEnded?.(mouseTouch(e), e);
                    });
                }
                if (listener.onTouchesBegan) on('touch-start', (e) => listener.onTouchesBegan(e.getTouches().map(uiTouch), e));
                if (listener.onTouchesMoved) on('touch-move', (e) => listener.onTouchesMoved(e.getTouches().map(uiTouch), e));
                if (listener.onTouchesEnded) on('touch-end', (e) => listener.onTouchesEnded(e.getTouches().map(uiTouch), e));
                if (listener.onKeyPressed) on('keydown', (e) => listener.onKeyPressed(e.keyCode, e));
                if (listener.onKeyReleased) on('keyup', (e) => listener.onKeyReleased(e.keyCode, e));
                bound.set(listener, handlers);
                return listener;
            },
            removeListener,
            removeListeners (target: any) {
                for (const listener of Array.from(bound.keys())) if (target === undefined || listener === target || listener.event === target) removeListener(listener);
            },
            removeAllListeners () { for (const listener of Array.from(bound.keys())) removeListener(listener); },
            pauseTarget () { },
            resumeTarget () { },
        };
    }
    if (legacy.EventListener === undefined) {
        legacy.EventListener = {
            UNKNOWN: 0, TOUCH_ONE_BY_ONE: 1, TOUCH_ALL_AT_ONCE: 2, KEYBOARD: 3, MOUSE: 4, ACCELERATION: 6, CUSTOM: 8,
            create (listener: any) { return listener; },
        };
    }
})();

/** 2.x cc.randomMinus1To1(): a random number in [-1, 1). */
export function legacyRandomMinus1To1(): number {
    return (Math.random() - 0.5) * 2;
}

// 2.x collision-manager colliders exposed their world shape as `collider.world`
// ({ points, aabb, preAabb, radius, position }); 3.x colliders have worldPoints/worldAABB/...
(() => {
    const proto: any = Collider2D && Collider2D.prototype;
    if (!proto || 'world' in proto) return;
    const previousBounds = new WeakMap<Collider2D, Rect>();
    director?.on?.(Director.EVENT_BEFORE_PHYSICS, () => {
        if (!PhysicsSystem2D?.PHYSICS_BUILTIN) return;
        // The builtin world updates its shapes before emitting contacts.
        const world = PhysicsSystem2D?.instance?.physicsWorld as unknown as {
            _shapes?: { collider: Collider2D; worldAABB: Readonly<Rect> }[];
        };
        for (const shape of world?._shapes || []) {
            const previous = previousBounds.get(shape.collider);
            if (previous) previous.set(shape.worldAABB);
            else previousBounds.set(shape.collider, new Rect(shape.worldAABB));
        }
    });
    Object.defineProperty(proto, 'world', {
        configurable: true,
        enumerable: false,
        get(this: any) {
            const self = this;
            const own = () => (self.__legacyRun ? self.__legacyWorld : null); // no box2d shape behind it
            return {
                get points () { const w = own(); return (w ? w.points : self.worldPoints) || []; },
                get aabb () { return self.worldAABB; },
                get preAabb () { return own()?.preAabb ?? previousBounds.get(self) ?? self.worldAABB; },
                get radius () { const w = own(); return w ? w.radius : self.worldRadius; },
                get position () { const w = own(); return w ? w.position : self.worldPosition; },
            };
        },
    });
})();

// 2.x Canvas kept its node centred on the visible area and sized to it, at load and on every
// resize / resolution policy change (games switch fitWidth/fitHeight for the device ratio).
// 3.x leaves that to a Widget, which converted scenes do not have: the Canvas stayed at the
// design size, so touch UI coordinates no longer matched node world positions.
(() => {
    const proto: any = Canvas && Canvas.prototype;
    if (!proto || proto.__legacyFitPatched) return;
    proto.__legacyFitPatched = true;
    const resize = proto._onResizeCamera;
    proto._onResizeCamera = function (this: any) {
        const node: Node = this.node;
        const widget: any = node && node.getComponent('cc.Widget');
        if (node && node.parent && !(node.parent as any)._uiProps?.uiTransformComp && !(widget && widget.enabledInHierarchy)) {
            const size = view.getVisibleSize();
            const transform = node.getComponent(UITransform);
            if (transform) {
                if (transform.width !== size.width || transform.height !== size.height) transform.setContentSize(size.width, size.height);
                const x = size.width * transform.anchorX;
                const y = size.height * transform.anchorY;
                if (node.position.x !== x || node.position.y !== y) node.setPosition(x, y, node.position.z);
            }
        }
        const result = resize && resize.call(this);
        const camera: any = this._cameraComponent;
        if (node && this._alignCanvasWithScreen && camera?.projection === Camera.ProjectionType.PERSPECTIVE) {
            // Creator 2.x placed an aligned perspective camera one visible half-height
            // from the framing plane, projected through the camera's vertical field of view.
            const halfHeight = view.getVisibleSize().height / 2;
            const distance = halfHeight / Math.tan(camera.fov * Math.PI / 360);
            if (Number.isFinite(distance) && distance > 0) {
                const { x, y } = camera.node.worldPosition;
                camera.node.setWorldPosition(x, y, node.worldPosition.z + distance);
            }
        } else if (camera && camera.__legacyZoom && camera.__legacyZoom !== 1) {
            camera.orthoHeight /= camera.__legacyZoom;
        }
        return result;
    };
})();

// VideoPlayer syncs its fullscreen setting as soon as metadata loads.
if (sys.isBrowser && typeof screen?.fullScreen === 'function' && typeof screen.exitFullScreen === 'function') {
    const exitFullScreen = screen.exitFullScreen.bind(screen);
    screen.exitFullScreen = () => screen.fullScreen() ? exitFullScreen() : Promise.resolve();
}

// Browser video in 2.x used the intrinsic aspect ratio inside its layout rectangle.
if (sys.isBrowser && typeof document !== 'undefined' && document.head && !document.getElementById('legacy-video-layout')) {
    const style = document.createElement('style');
    style.id = 'legacy-video-layout';
    style.textContent = 'video.cocosVideo { object-fit: contain !important; }';
    document.head.appendChild(style);
}

// 2.x cameras with alignWithScreen (the default) followed the visible height every frame:
// orthoHeight = visibleHeight / 2 / zoomRatio. 3.x does that only for the camera a Canvas
// drives; the migrator gives the other aligned 2.x cameras orthoHeight = designHeight / 2,
// which crops a taller screen (9:19.5 under FIXED_WIDTH). Keep those cameras aligned.
(() => {
    if (!Camera || !director || !Director || !Canvas) return;
    const d: any = director;
    if (Object.prototype.hasOwnProperty.call(d, '__legacyAlignWithScreen')) return;
    d.__legacyAlignWithScreen = true;
    const aligned = new WeakMap<any, boolean>();
    let cameras: any[] = [];
    let owned = new Set<any>();
    let frames = 0;
    const rememberAlignment = (camera: Camera, designHalf: number) => {
        if (aligned.has(camera)) return;
        const zoom = (camera as any).__legacyZoom ?? 1;
        aligned.set(camera, camera.projection === Camera.ProjectionType.ORTHO && Math.abs(camera.orthoHeight * zoom - designHalf) < 0.5);
    };
    const refresh = () => {
        const scene: any = director.getScene();
        cameras = scene ? scene.getComponentsInChildren(Camera) : [];
        owned = new Set(scene ? scene.getComponentsInChildren(Canvas).map((c: any) => c.cameraComponent).filter(Boolean) : []);
    };
    // A scene can call setDesignResolutionSize from onLoad before the first draw.
    director.on(Director.EVENT_BEFORE_SCENE_LAUNCH, (scene: Scene) => {
        const designHalf = view.getDesignResolutionSize().height / 2;
        for (const camera of scene.getComponentsInChildren(Camera)) rememberAlignment(camera, designHalf);
    });
    director.on(Director.EVENT_AFTER_SCENE_LAUNCH, () => { frames = 0; refresh(); });
    director.on(Director.EVENT_BEFORE_DRAW, () => {
        if (++frames % 60 === 0) refresh();
        const half = view.getVisibleSize().height / 2;
        const designHalf = view.getDesignResolutionSize().height / 2;
        for (const camera of cameras) {
            if (!camera || !camera.isValid || !camera.enabledInHierarchy || owned.has(camera)) continue;
            const zoom = camera.__legacyZoom ?? 1;
            rememberAlignment(camera, designHalf);
            if (!aligned.get(camera)) continue;
            const target = half / zoom;
            if (Math.abs(camera.orthoHeight - target) > 1e-3) camera.orthoHeight = target;
        }
    });
})();

// 2.x Camera.zoomRatio (> 1 enlarges the content); 3.x orthographic cameras use orthoHeight.
defineAccessor(Camera && Camera.prototype, 'zoomRatio', (camera: any) => camera.__legacyZoom ?? 1, (camera: any, value: number) => {
    const zoom = value > 0 && Number.isFinite(value) ? value : 1;
    const previous = camera.__legacyZoom ?? 1;
    camera.orthoHeight = camera.orthoHeight * previous / zoom;
    camera.__legacyZoom = zoom;
});

// 2.x sp.Skeleton.findAnimation read the skeleton data directly; 3.x answers null until the
// component has built its runtime skeleton (onLoad), e.g. right after `skeletonData = x` on a
// node that is not loaded yet, and callers read `.duration` of null.
(() => {
    const proto: any = sp && sp.Skeleton && sp.Skeleton.prototype;
    if (!proto || proto.__legacyFindAnimation) return;
    proto.__legacyFindAnimation = true;
    const find = proto.findAnimation;
    proto.findAnimation = function (this: any, name: string) {
        const found = find.call(this, name);
        if (found) return found;
        const data = this.skeletonData && this.skeletonData.getRuntimeData && this.skeletonData.getRuntimeData(true);
        return data && data.findAnimation ? data.findAnimation(name) : null;
    };
})();

/** `x instanceof legacyVec2Like`: 2.x `instanceof cc.Vec2`, true for 3.x Vec3 positions too. */
export const legacyVec2Like: any = {
    [Symbol.hasInstance] (value: any) { return value instanceof Vec2 || value instanceof Vec3; },
};

// 2.x node.skewX / skewY (degrees) -> the 3.x UISkew component, added on first non-zero write.
(() => {
    if (!UISkew) return;
    const skewOf = (node: Node, create: boolean): any => node.getComponent(UISkew) || (create ? node.addComponent(UISkew) : null);
    defineProperty('skewX', (node) => skewOf(node, false)?.x ?? 0, (node, value) => {
        const skew = skewOf(node, !!value);
        if (skew) skew.x = value;
    });
    defineProperty('skewY', (node) => skewOf(node, false)?.y ?? 0, (node, value) => {
        const skew = skewOf(node, !!value);
        if (skew) skew.y = value;
    });
})();

// 2.x positions were Vec2: `node.position.equals(v2(...))` compared x/y. 3.x positions are Vec3,
// and Vec3.equals(Vec2) compares z against undefined (never equal: movement loops never end).
(() => {
    const proto: any = Vec3 && Vec3.prototype;
    if (!proto || proto.__legacyEquals) return;
    proto.__legacyEquals = true;
    for (const name of ['equals', 'strictEquals']) {
        const original = proto[name];
        if (typeof original !== 'function') continue;
        proto[name] = function (this: Vec3, other: any, epsilon?: number) {
            if (other && other.z === undefined && typeof other.x === 'number') {
                return original.call(this, new Vec3(other.x, other.y, this.z), epsilon);
            }
            return original.call(this, other, epsilon);
        };
    }
})();

// Same for arithmetic: `node.position.clone().add(v2(dx, dy))` was Vec2 + Vec2 in 2.x; with a
// Vec3 receiver the missing z made it NaN (and the node's z with it).
(() => {
    const proto: any = Vec3 && Vec3.prototype;
    if (!proto || proto.__legacyVec2Operands) return;
    proto.__legacyVec2Operands = true;
    const lift = (other: any, z: number) => (other && typeof other === 'object' && other.z === undefined && typeof other.x === 'number' ? new Vec3(other.x, other.y, z) : other);
    for (const [name, z] of [['add', 0], ['subtract', 0], ['multiply', 1], ['divide', 1]] as [string, number][]) {
        const original = proto[name];
        if (typeof original !== 'function') continue;
        proto[name] = function (this: Vec3, other: any) { return original.call(this, lift(other, z)); };
    }
    const lerp = proto.lerp;
    if (typeof lerp === 'function') {
        proto.lerp = function (this: Vec3, to: any, ratio: number) { return lerp.call(this, lift(to, this.z), ratio); };
    }
})();

// 2.x vec.divide(2) and vec.multiply(2) took a number and returned a new vector; 3.x divides by
// the components of a vector (NaN for a number).
(() => {
    for (const VecClass of [Vec2, Vec3, Vec4] as any[]) {
        const proto = VecClass && VecClass.prototype;
        if (!proto || proto.__legacyNumberOperands) continue;
        proto.__legacyNumberOperands = true;
        for (const [name, factor] of [['multiply', (n: number) => n], ['divide', (n: number) => 1 / n]] as [string, (n: number) => number][]) {
            const original = proto[name];
            if (typeof original !== 'function') continue;
            proto[name] = function (this: any, other: any, out?: any) {
                if (typeof other !== 'number') return original.call(this, other);
                return (out ? out.set(this) : this.clone()).multiplyScalar(factor(other));
            };
        }
    }
})();

// 2.x cc.loader.loadResDir(dir, cb(err, assets, urls)) passed the resource paths as a third
// argument; 3.x Bundle.loadDir only passes the assets (urls undefined: `urls.length` threw).
// Assets also remember their 2.x style url (bundle/path.ext) for code treating them as urls.
(() => {
    const proto = AssetManager && AssetManager.Bundle && (AssetManager.Bundle.prototype as any);
    if (!proto || proto.__legacyLoadDirUrls) return;
    proto.__legacyLoadDirUrls = true;
    const loadDir = proto.loadDir;
    if (typeof loadDir !== 'function') return;
    proto.loadDir = function (this: any, dir: string, ...args: any[]) {
        const last = args.length - 1;
        const onComplete = last >= 0 && typeof args[last] === 'function' ? args[last] : null;
        if (!onComplete || onComplete.length < 3) return loadDir.call(this, dir, ...args);
        const AssetClass: any = (cclegacy as any).Asset;
        const type = typeof args[0] === 'function' && AssetClass && (args[0] === AssetClass || args[0].prototype instanceof AssetClass) ? args[0] : undefined;
        const infos: any[] = (this.getDirWithPath && this.getDirWithPath(dir, type)) || [];
        args[last] = (err: any, assets: any) => {
            const list = Array.isArray(assets) ? assets : [];
            const urls = infos.map((info) => info.path);
            list.forEach((asset: any, index: number) => {
                if (asset && typeof asset === 'object' && urls[index] && asset.__legacyUrl === undefined) {
                    asset.__legacyUrl = `${this.name}/${urls[index]}${asset._native && asset._native.startsWith('.') ? asset._native : ''}`;
                }
            });
            onComplete(err, assets, urls);
        };
        return loadDir.call(this, dir, ...args);
    };
})();

// Creator 1.x loadRes() of a .json / .txt gave the parsed object / the string itself; 2.0+ gives a
// JsonAsset / TextAsset. Loaded assets answer for their content too (`data[level].name`,
// `text.split(...)`), under names the asset class does not use.
(() => {
    const proto = AssetManager && AssetManager.Bundle && (AssetManager.Bundle.prototype as any);
    const load = proto && proto.load;
    if (typeof load !== 'function' || load.__legacyContent) return;
    const expose = (asset: any) => {
        if (!asset || typeof asset !== 'object') return;
        if (Array.isArray(asset)) { asset.forEach(expose); return; }
        const json = asset.json;
        if (!json || typeof json !== 'object' || asset.__legacyContent || !(JsonAsset && asset instanceof JsonAsset)) return;
        Object.defineProperty(asset, '__legacyContent', { value: true });
        for (const key of [...Object.keys(json), ...(Array.isArray(json) ? ['length'] : [])]) {
            if (!(key in asset)) Object.defineProperty(asset, key, { configurable: true, enumerable: key !== 'length', get: () => json[key], set: (v) => { json[key] = v; } });
        }
    };
    const wrapped = function (this: any, ...args: any[]) {
        const last = args.length - 1;
        const onComplete = last >= 0 && typeof args[last] === 'function' ? args[last] : null;
        // An image loaded without a type was a Texture2D in 2.x (an ImageAsset in 3.x).
        const typed = typeof args[1] === 'function' && last > 1 && Asset && args[1].prototype instanceof Asset;
        const texture = (asset: any) => {
            if (typed || !ImageAsset || !(asset instanceof ImageAsset)) return asset;
            const image: any = asset;
            if (!image.__legacyTexture) {
                image.__legacyTexture = new Texture2D();
                image.__legacyTexture.image = asset;
                image.__legacyTexture.name = asset.name;
            }
            return image.__legacyTexture;
        };
        if (onComplete) args[last] = (err: any, data: any, ...rest: any[]) => {
            if (!err) expose(data);
            onComplete(err, Array.isArray(data) ? data.map(texture) : texture(data), ...rest);
        };
        return load.apply(this, args);
    };
    (wrapped as any).__legacyContent = true;
    proto.load = wrapped;
    const text = TextAsset && (TextAsset.prototype as any);
    for (const name of ['split', 'trim', 'replace', 'match', 'search', 'indexOf', 'lastIndexOf', 'substring', 'substr', 'slice', 'charAt', 'charCodeAt', 'toLowerCase', 'toUpperCase']) {
        if (text && !(name in text)) Object.defineProperty(text, name, { configurable: true, writable: true, value (this: any, ...args: any[]) { return (String.prototype as any)[name].apply(this.text, args); } });
    }
})();

// Games read raw files by their 2.x build address with a plain XMLHttpRequest
// ('res/raw-assets/resources/dir/file.zip'); 3.x builds name them by uuid.
(() => {
    if (loader && typeof (loader as any).getXMLHttpRequest !== 'function') {
        Object.defineProperty(loader, 'getXMLHttpRequest', { configurable: true, value: () => new XMLHttpRequest() });
    }
    const proto: any = typeof XMLHttpRequest === 'function' ? XMLHttpRequest.prototype : null;
    if (!proto || proto.__legacyRawAssets) return;
    const open = proto.open;
    proto.open = function (this: any, method: string, address: any, ...rest: any[]) {
        const match = typeof address === 'string' && address.match(RAW_ASSET);
        const infos: any[] = match ? (resources as any)?._config?.paths?.get(match[1]) || (resources as any)?.config?.paths?.get(match[1]) || [] : [];
        const target = match && infos.length ? assetManager.utils.getUrlWithUuid(infos[0].uuid, { isNative: true, nativeExt: match[2] }) : address;
        return open.call(this, method, target, ...rest);
    };
    proto.__legacyRawAssets = true;
})();

const legacyColliderNames: Readonly<Record<string, string>> = {
    'cc.Collider': 'cc.Collider2D',
    'cc.BoxCollider': 'cc.BoxCollider2D',
    'cc.CircleCollider': 'cc.CircleCollider2D',
    'cc.PolygonCollider': 'cc.PolygonCollider2D',
    'cc.PhysicsCollider': 'cc.Collider2D',
    'cc.PhysicsBoxCollider': 'cc.BoxCollider2D',
    'cc.PhysicsCircleCollider': 'cc.CircleCollider2D',
    'cc.PhysicsPolygonCollider': 'cc.PolygonCollider2D',
    'cc.PhysicsChainCollider': 'cc.PolygonCollider2D',
    'cc.Collider3D': 'cc.Collider',
    'cc.BoxCollider3D': 'cc.BoxCollider',
    'cc.SphereCollider3D': 'cc.SphereCollider',
    'cc.CapsuleCollider3D': 'cc.CapsuleCollider',
    'cc.MeshCollider3D': 'cc.MeshCollider',
};

export function legacyColliderClassName(name: string): string {
    return legacyColliderNames[name] ?? name;
}

// 2.x had two 2D systems: the collision manager (cc.BoxCollider / CircleCollider / PolygonCollider:
// overlap callbacks, no bodies) and box2d (cc.RigidBody + cc.Physics*Collider). 3.x runs one backend.
// With "builtin" it is the port of the collision manager. With box2d the collision-manager colliders
// would become solid fixtures on a static ground body, so this port of the 2.x manager runs them.
type LegacyContactPair = { a: any, b: any, touching: boolean };

export class LegacyCollisionSystem {
    private _enabled: boolean | null = null;
    private colliders: any[] = [];
    private contacts: LegacyContactPair[] = [];
    enabledDrawBoundingBox = false;
    enabledDebugDraw = false;

    /** Until the game sets it, it follows the 3.x physics switch (projects upgraded before this class existed). */
    get enabled (): boolean { return this._enabled ?? !!PhysicsSystem2D.instance.enable; }
    set enabled (value: boolean) { this._enabled = !!value; }

    attachDebugDrawToCamera () { }
    detachDebugDrawFromCamera () { }

    add (collider: any) {
        if (this.colliders.includes(collider)) return;
        for (const other of this.colliders) if (this.shouldCollide(collider, other)) this.contacts.push({ a: other, b: collider, touching: false });
        this.colliders.push(collider);
        this.updateCollider(collider);
    }

    remove (collider: any) {
        const index = this.colliders.indexOf(collider);
        if (index < 0) return;
        this.colliders.splice(index, 1);
        const own = this.contacts.filter((c) => c.a === collider || c.b === collider);
        this.contacts = this.contacts.filter((c) => c.a !== collider && c.b !== collider);
        for (const contact of own) if (contact.touching) this.emit(Contact2DType.END_CONTACT, contact);
    }

    regroup (collider: any) {
        if (!this.colliders.includes(collider)) return;
        this.remove(collider);
        this.add(collider);
    }

    shouldCollide (a: any, b: any): boolean {
        const matrix = PhysicsSystem2D.instance.collisionMatrix as any;
        return a.node !== b.node && !!(matrix[a.group] & b.group) && !!(matrix[b.group] & a.group);
    }

    step () {
        if (!this.enabled) return;
        for (const collider of this.colliders) this.updateCollider(collider);
        const results: [string, LegacyContactPair][] = [];
        for (const contact of this.contacts) {
            const hit = this.test(contact.a.__legacyWorld, contact.b.__legacyWorld);
            if (hit) results.push([contact.touching ? 'legacy-collision-stay' : Contact2DType.BEGIN_CONTACT, contact]);
            else if (contact.touching) results.push([Contact2DType.END_CONTACT, contact]);
            contact.touching = hit;
        }
        for (const [type, contact] of results) this.emit(type, contact);
    }

    private emit (type: string, { a, b }: LegacyContactPair) {
        (PhysicsSystem2D.instance as any).emit(type, a, b);
        a.emit(type, a, b);
        b.emit(type, b, a);
    }

    private test (a: any, b: any): boolean {
        if (!a.aabb.intersects(b.aabb)) return false;
        if (a.points && b.points) return Intersection2D.polygonPolygon(a.points, b.points);
        if (!a.points && !b.points) return Intersection2D.circleCircle(a.position, a.radius, b.position, b.radius);
        const [polygon, circle] = a.points ? [a, b] : [b, a];
        return Intersection2D.polygonCircle(polygon.points, circle.position, circle.radius);
    }

    private updateCollider (collider: any) {
        const world = collider.__legacyWorld || (collider.__legacyWorld = { aabb: new Rect(), preAabb: new Rect(), points: collider.radius === undefined ? [] : null, position: new Vec2(), radius: 0 });
        world.preAabb.set(world.aabb);
        const m = collider.node.worldMatrix;
        const { x: ox, y: oy } = collider.offset;
        const at = (x: number, y: number, out: Vec2) => out.set(m.m00 * x + m.m04 * y + m.m12, m.m01 * x + m.m05 * y + m.m13);
        if (!world.points) {
            at(ox, oy, world.position);
            world.radius = Math.hypot(m.m00, m.m01) * collider.radius;
            world.aabb.set(world.position.x - world.radius, world.position.y - world.radius, world.radius * 2, world.radius * 2);
            return;
        }
        const size = collider.size;
        const corners: { x: number, y: number }[] = collider.points || [{ x: -size.width / 2, y: -size.height / 2 }, { x: -size.width / 2, y: size.height / 2 },
            { x: size.width / 2, y: size.height / 2 }, { x: size.width / 2, y: -size.height / 2 }];
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        world.points.length = corners.length;
        corners.forEach((corner, i) => {
            const p = at(corner.x + ox, corner.y + oy, world.points[i] || (world.points[i] = new Vec2()));
            minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
            minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
        });
        world.aabb.set(minX, minY, maxX - minX, maxY - minY);
    }
}

let legacyCollisionSystem: LegacyCollisionSystem | null = null;
let legacyBox2DFrameOrder = false;
let legacyBox2DPoolUsed = false;
const usesOwnCollisionSystem = () => !!PhysicsSystem2D && !PhysicsSystem2D.PHYSICS_BUILTIN && !PhysicsSystem2D.PHYSICS_NONE;

/** 2.x cc.director.getCollisionManager(). */
export function legacyCollisionManager (): any {
    if (!usesOwnCollisionSystem()) {
        const system = PhysicsSystem2D.instance;
        defineAccessor(system, 'enabled', (self) => self.enable, (self, value) => { self.enable = value; });
        for (const [name, bit] of [['enabledDebugDraw', 0x01], ['enabledDrawBoundingBox', 0x04]] as const) {
            defineAccessor(system, name, (self) => !!(self.debugDrawFlags & bit), (self, value) => {
                self.debugDrawFlags = value ? self.debugDrawFlags | bit : self.debugDrawFlags & ~bit;
            });
        }
        return system;
    }
    if (!legacyCollisionSystem) {
        const manager = legacyCollisionSystem = new LegacyCollisionSystem();
        class LegacyCollisionStep extends System {
            update () { if (legacyBox2DFrameOrder) manager.step(); }
            postUpdate () { if (!legacyBox2DFrameOrder) manager.step(); }
        }
        director.registerSystem('legacy-collision', new LegacyCollisionStep(), System.Priority.MEDIUM);
    }
    return legacyCollisionSystem;
}

/** Opt in before loading scenes whose Box2D contacts depend on the 2.x vector precision. */
export function enableLegacyBox2DVectorPrecision (): void {
    if (!PhysicsSystem2D.PHYSICS_BOX2D) return;

    type Box2DVector = { data: Float32Array | Float64Array };
    const backend = PhysicsSystem2D.instance.physicsWorld as { impl?: { GetGravity?: () => Box2DVector } };
    const gravity = backend?.impl?.GetGravity?.();
    if (!(gravity?.data instanceof Float32Array)) return;

    const Vector = gravity.constructor;
    const prototype = Vector.prototype;
    if (Object.getOwnPropertyDescriptor(prototype, 'data')) return;

    // Matrix columns also use Vec2, with views into the matrix's shared storage.
    // Keep those views together. Standalone vectors can store the solver's writes as doubles.
    const widen = (data: Box2DVector['data']) =>
        data instanceof Float32Array && data.byteLength === data.buffer.byteLength ? new Float64Array(data) : data;
    Object.defineProperty(prototype, 'data', {
        configurable: true,
        set (this: Box2DVector, data: Box2DVector['data']) {
            Object.defineProperty(this, 'data', {
                value: widen(data), writable: true, enumerable: true, configurable: true,
            });
        },
    });
    for (const vector of Object.values(Vector)) {
        if (vector instanceof Vector) (vector as Box2DVector).data = widen((vector as Box2DVector).data);
    }
}

/** 2.x Box2D normally advanced once per frame at the configured game frame rate. */
export function legacyPhysicsManager (): PhysicsSystem2D {
    const physics = PhysicsSystem2D.instance;
    const legacy = physics as PhysicsSystem2D & { __legacyFrameStep?: boolean };
    if (legacy.__legacyFrameStep || !usesOwnCollisionSystem()) return physics;

    const postUpdate = physics.postUpdate;
    const state = physics as unknown as { _accumulator: number };
    let accumulatedStep = physics.fixedTimeStep === 0.0166667 ? 1 / 60 : physics.fixedTimeStep;
    let useAccumulator = false;
    legacy.postUpdate = function (dt: number) {
        if (!this.enable || !this.autoSimulation) return postUpdate.call(this, dt);
        if (useAccumulator) {
            const limit = 0.2;
            const elapsed = Math.min(dt, limit);
            this.maxSubSteps = Math.ceil(limit / this.fixedTimeStep);
            this.resetAccumulator(Math.min(state._accumulator, limit - elapsed));
            return postUpdate.call(this, elapsed);
        }
        const step = 1 / (Number(game.frameRate) || 60);
        this.fixedTimeStep = step;
        this.resetAccumulator(step);
        postUpdate.call(this, step);
        this.resetAccumulator(0);
    };
    Object.defineProperty(legacy, 'enabledAccumulator', {
        get: () => useAccumulator,
        set: (enabled: boolean) => {
            if (enabled === useAccumulator) return;
            if (enabled) legacy.fixedTimeStep = accumulatedStep;
            else accumulatedStep = legacy.fixedTimeStep;
            useAccumulator = enabled;
            legacy.resetAccumulator(0);
        },
        configurable: true,
    });
    legacy.__legacyFrameStep = true;
    return physics;
}

/** Select the Creator 2.x update phase when the project uses its original JS Box2D kernel. */
export function enableLegacyBox2DFrameOrder (): void {
    if (!PhysicsSystem2D.PHYSICS_BOX2D || legacyBox2DFrameOrder) return;
    const world = (PhysicsSystem2D.instance.physicsWorld as any)?.impl;
    const gravity = world?.GetGravity?.();
    if (!gravity || 'data' in gravity) return;

    // Retire the proxy allocation history of a scene that reused pooled bodies.
    director.on(Director.EVENT_BEFORE_SCENE_LAUNCH, () => {
        if (!legacyBox2DPoolUsed) return;
        legacyBox2DPoolUsed = false;
        if (world.GetProxyCount() !== 0 || world.GetContactCount() !== 0) return;
        const manager = world.m_contactManager;
        manager.m_broadPhase = new manager.m_broadPhase.constructor();
    });

    // Keep authored static angles from picking up quaternion conversion noise.
    const initializedBodies = new WeakSet<object>();
    const radiansPerDegree = Math.PI / 180;
    const step = world.Step;
    world.Step = function (...args: any[]) {
        for (let body = this.GetBodyList(); body; body = body.GetNext()) {
            if (body.GetType() !== 0 || initializedBodies.has(body)) continue;
            initializedBodies.add(body);
            const angle = body.GetAngle();
            const degrees = angle / radiansPerDegree;
            const authored = Math.round(degrees * 10000) / 10000;
            const normalized = authored * radiansPerDegree;
            if (Math.abs(authored - degrees) < 1e-10 && normalized !== angle) {
                body.m_sweep.a = body.m_sweep.a0 = normalized;
                body.m_xf.q.SetAngle(normalized);
            }
        }
        return step.apply(this, args);
    };

    const physics = legacyPhysicsManager();
    const { update, postUpdate } = physics;
    physics.update = function (dt: number) {
        update.call(this, dt);
        postUpdate.call(this, dt);
    };
    physics.postUpdate = () => {};
    legacyBox2DFrameOrder = true;
}

export function usesLegacyBox2DFrameOrder (): boolean {
    return legacyBox2DFrameOrder;
}

export function markLegacyBox2DPoolUsed (): void {
    if (legacyBox2DFrameOrder) legacyBox2DPoolUsed = true;
}

(() => {
    const proto: any = Collider2D && Collider2D.prototype;
    if (!proto || proto.__legacyManagerPatched) return;
    proto.__legacyManagerPatched = true;
    // Marked by the converter (LegacyColliderFields), or a collider without a body: 2.x physics
    // colliders always had one (cc.PhysicsCollider requires cc.RigidBody).
    const isLegacy = (c: any) => usesOwnCollisionSystem() && (c.__legacyManager || !c.node.getComponent(RigidBody2D));
    const { onEnable, onDisable, onDestroy, apply } = proto;
    proto.onEnable = function (this: any) {
        if (!isLegacy(this)) { onEnable.call(this); return; }
        this.__legacyManager = this.__legacyRun = true;
        legacyCollisionManager().add(this);
    };
    proto.onDisable = function (this: any) {
        if (!this.__legacyRun) { onDisable.call(this); return; }
        this.__legacyRun = false;
        legacyCollisionManager().remove(this);
    };
    proto.onDestroy = function (this: any) { if (!this.__legacyManager || !usesOwnCollisionSystem()) onDestroy.call(this); };
    proto.apply = function (this: any) { if (!this.__legacyRun) apply.call(this); };
    const box = Object.getOwnPropertyDescriptor(proto, 'worldAABB');
    if (box && box.get) Object.defineProperty(proto, 'worldAABB', { ...box, get (this: any) { return this.__legacyRun ? this.__legacyWorld.aabb : box.get!.call(this); } });
    const group = Object.getOwnPropertyDescriptor(proto, 'group');
    if (group && group.set) Object.defineProperty(proto, 'group', { ...group, set (this: any, value: number) { group.set!.call(this, value); if (this.__legacyRun) legacyCollisionManager().regroup(this); } });
})();

/** 2.x physics queries never saw collision-manager colliders (cc.PolygonCollider...); in 3.x they share the world. */
const isPhysicsCollider = (collider: any) => !!collider && !!collider.body && !collider.__legacyManager;

/** 2.x cc.director.getPhysicsManager().testPoint(point): the first collider at a point, or null. */
export function legacyTestPoint (point: any): Collider2D | null {
    return PhysicsSystem2D.instance.testPoint(point).find(isPhysicsCollider) || null;
}

// 2.x PhysicsManager.rayCast(p1, p2, type); the 2.x RigidBody getters whose result vector was optional.
(() => {
    const system: any = PhysicsSystem2D && PhysicsSystem2D.prototype;
    if (system && !system.rayCast) system.rayCast = function (this: any, p1: any, p2: any, type?: any, mask?: number) { return this.raycast(p1, p2, type, mask).filter((hit: any) => isPhysicsCollider(hit.collider)); };
    const body: any = RigidBody2D && RigidBody2D.prototype;
    if (!body || body.__legacyOutVectors) return;
    for (const [name, args] of [['getWorldCenter', 0], ['getLocalCenter', 0], ['getWorldPoint', 1], ['getLocalPoint', 1], ['getWorldVector', 1], ['getLocalVector', 1], ['getLinearVelocityFromWorldPoint', 1]] as [string, number][]) {
        const original = body[name];
        if (typeof original !== 'function') continue;
        body[name] = function (this: any, ...params: any[]) { return original.call(this, ...params.slice(0, args), params[args] || new Vec2()); };
    }
    body.__legacyOutVectors = true;
})();

/** 2.x cc.url.raw('resources/a/b.ext'): the address of a raw asset, for cc.loader.load. */
export function legacyUrlRaw (path: string): string { return path; }

function legacyDirectoryEntries (dir: string, type?: any) {
    return (resources?.getDirWithPath(dir.replace(/^\/+|\/+$/g, ''), type) ?? [])
        .filter((entry) => {
            if (entry.ctor === ImageAsset || entry.ctor === SceneAsset) return false;
            const [owner, subAsset] = entry.uuid.split('@');
            if (entry.ctor !== SpriteFrame || !subAsset) return true;
            const parent = entry.path.slice(0, entry.path.lastIndexOf('/'));
            return resources.getInfoWithPath(parent, SpriteAtlas)?.uuid !== owner;
        });
}

/** Keep directory queries on migrated 2.x code limited to the assets the old importer exposed. */
export function legacyLoadDir (dir: string, ...args: any[]): void {
    const first = args[0];
    const hasType = typeof first === 'function' && (first === Asset || first.prototype instanceof Asset);
    if (hasType || args.length === 3) args.shift();
    const [progress, complete] = args.length > 1 ? args : [null, args[0]];
    const entries = legacyDirectoryEntries(dir, hasType ? first : undefined).map((entry) => {
        const path = entry.path.replace(/\/(?:texture|spriteFrame)$/, (suffix) =>
            entry.uuid.includes('@') && (entry.ctor === Texture2D || entry.ctor === SpriteFrame) ? '' : suffix);
        const rank = entry.ctor === Texture2D ? 1 : entry.ctor === SpriteFrame ? 2 : 0;
        return { uuid: entry.uuid, path, rank };
    });
    entries.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : a.rank - b.rank);
    assetManager.loadAny(entries.map(({ uuid }) => ({ uuid })), { bundle: resources.name, __outputAsArray__: true }, progress, (err, assets) => {
        const urls = entries.map(({ path }) => path);
        if (typeof complete === 'function' && complete.length >= 3 && Array.isArray(assets)) {
            assets.forEach((asset, index) => {
                if (asset && urls[index] && asset.__legacyUrl === undefined) {
                    asset.__legacyUrl = `${resources.name}/${urls[index]}${asset._native?.startsWith('.') ? asset._native : ''}`;
                }
            });
        }
        if (typeof complete === 'function') complete(err, assets, urls);
    });
}

/** 2.x cc.loader.releaseResDir(dir, type). */
export function legacyReleaseResDir (dir: string, type?: any): void {
    for (const info of legacyDirectoryEntries(dir, type)) resources.release(info.path, info.ctor);
}

// 2.x cc.loader.load('resources/dir/file.ext', cb) read a project file by its path: images as a
// Texture2D, .json parsed, anything else as text. 3.x only knows urls and extension-less paths.
(() => {
    const proto: any = loader && Object.getPrototypeOf(loader);
    const load = proto && proto.load;
    if (typeof load !== 'function' || load.__legacyPaths) return;
    const loadPath = (base: string, ext: string, done: (err: any, content?: any) => void) => {
        if (/^\.(png|jpe?g|webp|bmp|gif)$/i.test(ext)) {
            resources.load(`${base}/texture`, Texture2D, (err: any, texture: any) => {
                if (!err) { done(null, texture); return; }
                resources.load(base, ImageAsset, (error: any, image: any) => {
                    if (error) { done(error); return; }
                    const created = new Texture2D();
                    created.image = image;
                    done(null, created);
                });
            });
            return;
        }
        if (/^\.json$/i.test(ext)) {
            resources.load(base, JsonAsset, (err: any, asset: any) => done(err, asset && asset.json));
            return;
        }
        // Several raw files may share the extension-less path (a.scml, a.scon).
        const infos: any[] = (resources as any)._config?.paths?.get(base) || (resources as any).config?.paths?.get(base) || [];
        const next = (i: number) => {
            if (i >= infos.length) { done(new Error(`resources/${base}${ext} not found`)); return; }
            assetManager.loadAny(infos[i].uuid, (err: any, asset: any) => {
                const native: string = (asset && asset.nativeUrl) || '';
                if (err || !native.toLowerCase().endsWith(ext.toLowerCase())) { next(i + 1); return; }
                fetch(native).then((r) => r.text()).then((text) => done(null, text), done);
            });
        };
        next(0);
    };
    const wrapped = function (this: any, res: any, ...args: any[]) {
        const match = typeof res === 'string' && /^(?:assets\/)?resources\/(.+?)(\.[a-z0-9]+)$/i.exec(res);
        const onComplete = args[args.length - 1];
        if (!match || typeof onComplete !== 'function') return load.call(this, res, ...args);
        loadPath(match[1], match[2], onComplete);
        return undefined;
    };
    (wrapped as any).__legacyPaths = true;
    proto.load = wrapped;
})();

// 2.x audio code kept audio assets as url strings (`clip.substring(clip.lastIndexOf('/') + 1)`,
// `cc.audioEngine.play(url)`). An AudioClip answers the string methods with its 2.x style url.
(() => {
    const proto: any = AudioClip && AudioClip.prototype;
    if (!proto || proto.__legacyStringLike) return;
    proto.__legacyStringLike = true;
    const text = (clip: any) => String(clip.__legacyUrl || clip.nativeUrl || clip.name || '');
    for (const name of ['substring', 'substr', 'indexOf', 'lastIndexOf', 'toLowerCase', 'toUpperCase', 'split', 'startsWith', 'endsWith', 'includes', 'charAt', 'match']) {
        if (name in proto) continue;
        Object.defineProperty(proto, name, {
            configurable: true,
            enumerable: false,
            writable: true,
            value (this: any, ...args: any[]) { return (String.prototype as any)[name].apply(text(this), args); },
        });
    }
})();

// 2D nodes a 2.x scene had beside the Canvas live in a RenderRoot2D node in 3.x. Name lookups from
// the scene, or from such a node's parent, still see them as children of the scene.
(() => {
    const proto: any = Node && Node.prototype;
    if (!proto || proto.__legacySceneLookup) return;
    const isWrapper = (node: any) => !!node && node.name === 'RenderRoot2D' && !!node.parent && !node.parent.parent;
    for (const name of ['getChildByName', 'getChildByPath', 'getChildByUuid']) {
        const original = proto[name];
        if (typeof original !== 'function') continue;
        proto[name] = function (this: any, key: any, ...rest: any[]) {
            const found = original.call(this, key, ...rest);
            if (found || !key) return found;
            if (isWrapper(this)) return original.call(this.parent, key, ...rest);
            if (this.parent || !this.children) return found;
            for (const child of this.children) {
                const inside = isWrapper(child) ? original.call(child, key, ...rest) : null;
                if (inside) return inside;
            }
            return found;
        };
    }
    proto.__legacySceneLookup = true;
})();

// 3.8 cuts the canvas of a label at 2048 px and stretches it over the node: a long text (credits)
// came out tall and lost its last lines. 2.x drew it whole; allow what every WebGL device takes.
(() => {
    const proto: any = Label && Label.prototype;
    const layoutData = proto && Object.getOwnPropertyDescriptor(proto, 'textLayoutData');
    if (!layoutData || !layoutData.get || proto.__legacyTallText) return;
    const ENGINE_MAX = 2048;
    const DEVICE_MAX = 4096;
    const get = layoutData.get;
    Object.defineProperty(proto, 'textLayoutData', { ...layoutData, get (this: any) {
        const data = get.call(this);
        const size = data && data.canvasSize;
        if (size && !size.__legacyTall) {
            for (const key of ['width', 'height']) {
                let value = size[key];
                Object.defineProperty(size, key, {
                    configurable: true,
                    enumerable: true,
                    get: () => value,
                    set (next: number) { value = next === ENGINE_MAX && value > ENGINE_MAX ? Math.min(value, DEVICE_MAX) : next; },
                });
            }
            Object.defineProperty(size, '__legacyTall', { value: true });
        }
        return data;
    } });
    proto.__legacyTallText = true;
})();

declare module 'cc' {
    interface SpriteFrame {
        /** @deprecated 2.x accessor that returns the source texture even when dynamically packed. */
        getTexture(): SpriteFrame['texture'];
    }
}

// Members 2.x games call on engine objects that 3.x renamed or made private.
(() => {
    const add = (Class: any, members: { [name: string]: any }) => {
        const proto = Class && Class.prototype;
        if (!proto) return;
        for (const name of Object.keys(members)) if (!(name in proto)) Object.defineProperty(proto, name, { configurable: true, writable: true, value: members[name] });
    };
    add(Touch, { getLegacyUIDelta: legacyUIDelta });
    add(EventMouse, { getLegacyUIDelta: legacyUIDelta });
    add(EventTouch, {
        getUIPreviousLocation (this: any, out?: any) { return this.touch.getUIPreviousLocation(out); },
        getLegacyUIDelta (this: EventTouch, out?: Vec2) {
            return this.touch ? legacyUIDelta.call(this.touch, out) : (out || new Vec2()).set(0, 0);
        },
    });
    add(Event, {
        setUserData (this: any, data: any) { this.detail = data; },
        getUserData (this: any) { return this.detail; },
    });
    add(SpriteFrame, {
        // The picture's own texture, also while the frame is packed in the dynamic atlas; getRect() of
        // this frame then answers its place in that texture (the engine reads the others in the atlas).
        getTexture (this: any) {
            if (!this.original || !this.original._texture) return this.texture;
            this.getRect = (out?: any) => {
                const rect = (out || new Rect()).set(this.rect);
                if (this.original) { rect.x = this.original._x; rect.y = this.original._y; }
                return rect;
            };
            return this.original._texture;
        },
        setTexture (this: any, texture: any, rect?: any) { this.texture = texture; if (rect) this.rect = rect; return true; },
        textureLoaded (this: any) { return !!this.texture; },
    });
    add(Sprite, {
        _applySpriteFrameInsets () { /* 3.x reads the insets while filling */ },
        _applySpriteSize (this: any) { const f = this.spriteFrame; if (f && this.sizeMode !== Sprite.SizeMode.CUSTOM) this.node.getComponent(UITransform)?.setContentSize(f.rect.width, f.rect.height); },
    });
    // 2.x texture._image / getHtmlElementObj(): the HTML image or canvas (games draw it on a 2D canvas).
    const texture: any = Texture2D && Texture2D.prototype;
    if (texture && !('_image' in texture)) {
        Object.defineProperty(texture, '_image', { configurable: true, get (this: any) { return (this.image && this.image.data) || null; }, set () { } });
        if (!texture.getHtmlElementObj) texture.getHtmlElementObj = function (this: any) { return this._image; };
    }
    const sprite: any = Sprite && Sprite.prototype;
    // 2.x sized the node of a TRIMMED / RAW sprite to its frame when the sprite loaded; 3.x keeps the
    // size the scene stored, which is stale when the picture was replaced afterwards. Creator 2.0 kept it too.
    if (sprite && !sprite.__legacyPreloadSize) {
        const preload = sprite.__preload;
        sprite.__preload = function (this: any, ...args: any[]) {
            const result = preload && preload.apply(this, args);
            const frame = this._spriteFrame;
            if (!(game as any).__legacyStoredSpriteSizes && this.sizeMode !== Sprite.SizeMode.CUSTOM && frame && frame.rect && frame.rect.width > 0) this._applySpriteSize?.();
            return result;
        };
        sprite.__legacyPreloadSize = true;
    }
    if (sprite && !('_sgNode' in sprite)) {
        Object.defineProperty(sprite, '_sgNode', {
            configurable: true,
            get (this: any) {
                return {
                    setSpriteFrame: (frame: any) => { this.spriteFrame = null; this.spriteFrame = frame; },
                    setContentSize: (width: any, height?: number) => { this.node.setContentSize(width, height); },
                };
            },
        });
    }
})();

// 2.x cc.director.setDisplayStats(bool) -> 3.x profiler.
(() => {
    const d: any = director;
    if (!d || typeof d.setDisplayStats === 'function') return;
    d.setDisplayStats = (show: boolean) => {
        const p: any = (cclegacy as any).profiler;
        if (!p) return;
        if (show) p.showStats(); else p.hideStats();
    };
    d.isDisplayStats = () => {
        const p: any = (cclegacy as any).profiler;
        return !!(p && p.isShowingStats && p.isShowingStats());
    };
})();

/** 2.x `new cc.SpriteFrame(texture, rect, rotated, offset, originalSize)` (3.x takes no arguments). */
export function legacySpriteFrame(texture?: any, rect?: any, rotated?: boolean, offset?: any, originalSize?: any): SpriteFrame {
    const frame = new SpriteFrame();
    if (texture) {
        if (texture instanceof ImageAsset) {
            const tex = new Texture2D();
            tex.image = texture;
            frame.texture = tex;
        } else if (typeof texture === 'string') {
            (frame as any).__legacyUrl = texture;
        } else {
            frame.texture = texture;
        }
    }
    if (rect) frame.rect = new Rect(rect.x, rect.y, rect.width, rect.height);
    if (rotated) frame.rotated = true;
    if (offset) frame.offset = new Vec2(offset.x, offset.y);
    if (originalSize) frame.originalSize = new Size(originalSize.width, originalSize.height);
    return frame;
}

// 2.x Texture2D.initWithElement(canvas|img) + handleLoadedTexture(), initWithData(...).
(() => {
    const proto: any = Texture2D && Texture2D.prototype;
    if (!proto || proto.initWithElement) return;
    // 2.x textures made by a script did not repeat; 3.x ones do, and the last row shows up as a line above the first.
    const setWrapMode = proto.setWrapMode;
    if (setWrapMode) proto.setWrapMode = function (this: any, ...modes: any[]) { this.__legacyWrapSet = true; setWrapMode.apply(this, modes); };
    const clamp = (texture: any) => { if (setWrapMode && !texture.__legacyWrapSet) setWrapMode.call(texture, 2, 2); }; // CLAMP_TO_EDGE
    proto.initWithElement = function (this: Texture2D, element: any) {
        if (!element) return false;
        clamp(this);
        const load = () => { if (isValid(this, true)) this.image = new ImageAsset(element); };
        if ('complete' in element && !element.complete) element.addEventListener('load', load, { once: true });
        else load();
        return true;
    };
    proto.handleLoadedTexture = function () { };
    if (!proto.initWithData) {
        proto.initWithData = function (this: Texture2D, data: ArrayBufferView, format: number, width: number, height: number) {
            clamp(this);
            this.reset({ width, height, format });
            this.uploadData(data);
            return true;
        };
    }
})();

declare module 'cc' {
    interface Mask {
        readonly legacyMaskGraphics: Graphics | null;
    }
    interface RenderTexture {
        initWithSize(width?: number, height?: number, depthStencilFormat?: number): void;
        readLegacyPixels(data?: Uint8Array | null, x?: number, y?: number, width?: number, height?: number): Uint8Array | null;
    }
}

if (Mask?.prototype) {
    Object.defineProperty(Mask.prototype, 'legacyMaskGraphics', {
        configurable: true,
        get(this: Mask): Graphics | null {
            const component = this.subComp;
            return Graphics && component instanceof Graphics ? component : null;
        },
    });
}

// The 3.x render target starts with repeat addressing. Creator 2.x used clamped edges.
(() => {
    const proto = RenderTexture?.prototype;
    if (!proto || proto.initWithSize) return;
    const setWrapMode = proto.setWrapMode;
    const explicitWrap = new WeakSet<RenderTexture>();
    proto.setWrapMode = function (this: RenderTexture, ...modes) {
        explicitWrap.add(this);
        setWrapMode.apply(this, modes);
    };
    proto.initWithSize = function (this: RenderTexture, width?: number, height?: number) {
        const visible = view.getVisibleSize();
        this.reset({ width: Math.floor(width || visible.width), height: Math.floor(height || visible.height) });
        if (!explicitWrap.has(this)) {
            const clamp = RenderTexture.WrapMode.CLAMP_TO_EDGE;
            setWrapMode.call(this, clamp, clamp);
        }
    };
})();

// The Creator 2 framebuffer API took the output buffer first and truncated pixel coordinates.
defineOn(RenderTexture?.prototype, 'readLegacyPixels', function (this: RenderTexture,
    data?: Uint8Array | null, x = 0, y = 0, width?: number, height?: number): Uint8Array | null {
    return this.readPixels(Math.trunc(x), Math.trunc(y), width, height, data ?? undefined);
});

// Engine-deprecated Node accessors that warn on every read (width/height/anchorX/anchorY):
// 2.x code reaches them through untyped receivers the upgrader cannot rewrite. Quiet versions.
(() => {
    const quiet: [string, (n: Node) => any, (n: Node, v: any) => void][] = [
        ['width', (n) => n.getComponent(UITransform)?.width ?? 0, (n, v) => { transformOf(n).width = v; }],
        ['height', (n) => n.getComponent(UITransform)?.height ?? 0, (n, v) => { transformOf(n).height = v; }],
        ['anchorX', (n) => n.getComponent(UITransform)?.anchorX ?? 0.5, (n, v) => { transformOf(n).anchorX = v; }],
        ['anchorY', (n) => n.getComponent(UITransform)?.anchorY ?? 0.5, (n, v) => { transformOf(n).anchorY = v; }],
        ['childrenCount', (n) => n.children.length, () => { }],
    ];
    for (const [name, get, set] of quiet) {
        const current = Object.getOwnPropertyDescriptor(Node.prototype, name);
        if (current && !current.configurable) continue; // engine accessor locked: semantic-fix rewrites the reads
        Object.defineProperty(Node.prototype, name, {
            configurable: true,
            enumerable: false,
            get () { return get(this as Node); },
            set (value: any) { set(this as Node, value); },
        });
    }
})();

// 2.x took a disabled body out of the world and built it again, where its node is, when it was
// enabled. 3.x keeps it and writes its old place back to the node on every step: the inactive
// children of a moving node stayed behind.
(() => {
    const proto: any = RigidBody2D && RigidBody2D.prototype;
    if (!proto || proto.__legacyDisabledBodies) return;
    const { onEnable, onDisable, onDestroy } = proto;
    const bodies = () => (PhysicsSystem2D.instance.physicsWorld as any)?._bodies as any[] | undefined;
    const stopTracking = new WeakMap<RigidBody2D, () => void>();
    const takeBack = (comp: any) => {
        const list = bodies();
        if (comp.__legacyOut && list && !list.includes(comp.impl)) list.push(comp.impl);
        comp.__legacyOut = false;
    };
    // A contact callback runs inside the world step, where box2d refuses changes: like 2.x
    // (pushDelayEvent), a body switched on or off there follows after the step.
    const isStepping = () => !!PhysicsSystem2D.instance.stepping;
    const enable = function (this: any) {
        onEnable?.call(this);
        const { impl, node } = this;
        if (stopTracking.has(this) || !node || typeof impl?.nodeTransformChanged !== 'function' ||
            typeof impl.syncSceneToPhysics !== 'function') return;

        // 2.x listened for changes authored on this node. The 3.x dirty mask also includes
        // changes inherited from ancestors, which can teleport a body attached to a moving joint.
        const event = Node.EventType.TRANSFORM_CHANGED;
        const original = impl.syncSceneToPhysics;
        let changes = 0;
        const noteChange = (flags: number) => {
            if (isStepping()) return;
            if (legacyBox2DFrameOrder && impl.impl) impl.nodeTransformChanged(flags);
            else changes |= flags;
        };
        impl.syncSceneToPhysics = () => {
            const pending = changes;
            changes = 0;
            if (pending) impl.nodeTransformChanged(pending);
        };
        node.on(event, noteChange);
        stopTracking.set(this, () => {
            node.off(event, noteChange);
            impl.syncSceneToPhysics = original;
        });
    };
    const release = (comp: RigidBody2D) => {
        stopTracking.get(comp)?.();
        stopTracking.delete(comp);
    };
    const takeOut = function (this: any) {
        const list = bodies();
        const at = list && this.impl ? list.indexOf(this.impl) : -1;
        if (at < 0 || !this.impl.syncPositionToPhysics) return;
        list!.splice(at, 1);
        this.impl.resetVelocity?.();
        this.__legacyOut = true;
    };
    const takeOutLater = function (this: any) {
        if (this.__legacyGone || !this.isValid || this.enabledInHierarchy) return;
        release(this);
        if (onDisable) onDisable.call(this);
        takeOut.call(this);
    };
    const putBack = function (this: any) {
        const impl = this.impl;
        const body = impl.impl;
        const isolated = this.__legacyOut
            && typeof body?.GetFixtureList === 'function' && !body.GetFixtureList()
            && typeof body?.GetJointList === 'function' && !body.GetJointList();
        takeBack(this);
        // 2.x creates a new Box2D body at the head of the solver list on enable.
        // Recreate it only when no live fixture or joint holds a reference to the old body.
        if (isolated && typeof impl._destroy === 'function' && typeof impl._init === 'function') {
            impl._destroy();
            impl._init();
            return;
        }
        // SetActive alone does not refresh the flag read at body creation.
        body?.SetBullet?.(this.bullet);
        impl.syncPositionToPhysics?.();
        impl.syncRotationToPhysics?.();
    };
    const putBackLater = function (this: any) {
        if (this.__legacyGone || !this.isValid || !this.enabledInHierarchy) return;
        if (this.impl && this.impl.impl) putBack.call(this);
        enable.call(this);
    };
    proto.onDisable = function (this: any) {
        if (isStepping()) { (PhysicsSystem2D.instance as any)._callAfterStep(this, takeOutLater); return; }
        release(this);
        if (onDisable) onDisable.call(this);
        takeOut.call(this);
    };
    proto.onEnable = function (this: any) {
        if (isStepping()) { (PhysicsSystem2D.instance as any)._callAfterStep(this, putBackLater); return; }
        if (this.__legacyOut) putBack.call(this);
        enable.call(this);
    };
    // removeBody() only frees bodies of the list.
    proto.onDestroy = function (this: any) {
        release(this);
        if (this.__legacyOut) takeBack(this);
        this.__legacyGone = true;
        onDestroy?.call(this);
    };
    proto.__legacyDisabledBodies = true;
})();

// A static body that a joint ties to a moving one still followed its own linearVelocity in 2.x (a hook on rails).
// The 3.x box2d ignores the speed of static bodies: such a body becomes a kinematic one, which moves the same way.
(() => {
    const proto: any = RigidBody2D && RigidBody2D.prototype;
    const speed = proto && Object.getOwnPropertyDescriptor(proto, 'linearVelocity');
    if (!speed || !speed.get || !speed.set || proto.__legacyStaticSpeed) return;
    const STATIC = 0, KINEMATIC = 1;
    const jointed = (body: any) => {
        const scene: any = body.node && body.node.scene;
        return !!scene && scene.getComponentsInChildren(Joint2D).some((joint: any) => joint.connectedBody === body || joint.node.getComponent(RigidBody2D) === body);
    };
    Object.defineProperty(proto, 'linearVelocity', {
        ...speed,
        set (this: any, v: Vec2) {
            if (v && (v.x || v.y) && this.type === STATIC && jointed(this)) this.type = KINEMATIC;
            speed.set!.call(this, v);
        },
    });
    proto.__legacyStaticSpeed = true;
})();

// box2d of 3.8 takes a removed shape out of its list of moved shapes once, but a shape that moved twice since the last
// step is in there twice (created and moved, or two moves in a frame): the next step threw and the frame was lost.
(() => {
    const proto: any = PhysicsSystem2D && PhysicsSystem2D.prototype;
    if (!proto || proto.__legacyMoveBuffer || typeof proto.postUpdate !== 'function') return;
    const postUpdate = proto.postUpdate;
    proto.postUpdate = function (this: any, ...args: any[]) {
        const phase = this.physicsWorld?.impl?.m_contactManager?.m_broadPhase;
        const owner = phase && Object.getPrototypeOf(phase);
        if (owner && typeof owner.UnBufferMove === 'function' && !owner.__legacyMoveBuffer) {
            owner.UnBufferMove = function (this: any, proxy: any) {
                for (let i = 0; i < this.m_moveCount; i++) if (this.m_moveBuffer[i] === proxy) this.m_moveBuffer[i] = null;
            };
            owner.__legacyMoveBuffer = true;
        }
        return postUpdate.apply(this, args);
    };
    proto.__legacyMoveBuffer = true;
})();

// 2.x built a joint only between two loaded bodies. 3.x ties one without connectedBody to the world
// origin (a joint made by script before its connectedBody is set, or released with
// `connectedBody = null; apply()`) and fails when a body has not loaded yet: start() builds those.
(() => {
    const proto: any = Joint2D && Joint2D.prototype;
    if (!proto || typeof proto.onLoad !== 'function' || proto.__legacyJoint) return;
    const onLoad = proto.onLoad;
    const ready = (body: any) => !!(body && body.impl && body.impl.impl);
    proto.onLoad = function (this: any) {
        onLoad.call(this);
        const joint = this._joint;
        if (!joint || typeof joint._init !== 'function' || (MouseJoint2D && this instanceof MouseJoint2D)) return;
        const init = joint._init;
        joint._init = () => {
            if (ready(this.getComponent(RigidBody2D)) && ready(this.connectedBody)) init.call(joint);
        };
    };
    proto.__legacyJoint = true;
})();

// A cc.DistanceJoint added by script started rigid, 1 px long; a SpringJoint2D starts as a soft spring.
(() => {
    const proto: any = Node && Node.prototype;
    if (!proto || !SpringJoint2D || proto.__legacyDistanceJoint) return;
    const addComponent = proto.addComponent;
    proto.addComponent = function (this: any, type: any) {
        const component = addComponent.call(this, type);
        if (component && component instanceof SpringJoint2D) {
            component.frequency = 0;
            component.dampingRatio = 0;
            component.distance = 1;
        }
        return component;
    };
    proto.__legacyDistanceJoint = true;
})();

// A distance the game sets is the distance (3.x measures it between the bodies by default).
(() => {
    const proto: any = SpringJoint2D && SpringJoint2D.prototype;
    const desc = proto && Object.getOwnPropertyDescriptor(proto, 'distance');
    if (!desc || !desc.set || proto.__legacyDistance) return;
    Object.defineProperty(proto, 'distance', { ...desc, set (this: any, value: number) { this.autoCalcDistance = false; desc.set!.call(this, value); } });
    proto.__legacyDistance = true;
})();

// 2.x RichText always centred its text in the line; 3.8 has a verticalAlign property that starts at TOP, which
// draws every line a few pixels higher. No 2.x scene or script sets it, so TOP (0) means "not set".
(() => {
    const proto: any = RichText && RichText.prototype;
    if (!proto || proto.__legacyCentered || typeof proto._applyTextAttribute !== 'function') return;
    const apply = proto._applyTextAttribute;
    proto._applyTextAttribute = function (this: any, segment: any, ...args: any[]) {
        if (!this._verticalAlign) this._verticalAlign = 1; // VerticalTextAlignment.CENTER
        const label = segment && segment.comp; // got the alignment just before this call
        if (label && label.verticalAlign !== undefined && label.verticalAlign !== this._verticalAlign) label.verticalAlign = this._verticalAlign;
        return apply.call(this, segment, ...args);
    };
    proto.__legacyCentered = true;
})();

// 2.x line breaks (textUtils.fragmentText): at most 10 correction steps, then the last word of the line moves down, so
// a line can end one word earlier than in 3.8 (100 steps). The space at the end of a line stays (it counts for centred lines).
/** 2.x `cc.textUtils`: the word rules of the line breaks. Games replace them for their languages. */
export const legacyTextUtils: any = (() => {
    const letters = 'a-zA-Z0-9ÄÖÜäöüßéèçàùêâîôûаíìÍÌïÁÀáàÉÈÒÓòóŐőÙÚŰúűñÑæÆœŒÃÂãÔõěščřžýáíéóúůťďňĚŠČŘŽÁÍÉÓÚŤżźśóńłęćąŻŹŚÓŃŁĘĆĄ-яА-ЯЁё\u0600-\u06ff';
    return {
        label_wordRex: /([a-zA-Z0-9ÄÖÜäöüßéèçàùêâîôûа-яА-ЯЁё\u0600-\u06ff]+|\S)/,
        label_symbolRex: /^[!,.:;'}\]%?>、‘“》？。，！]/,
        label_lastWordRex: new RegExp(`([${letters}]+|\\S)$`),
        label_lastEnglish: new RegExp(`[${letters}]+$`),
        label_firstEnglish: new RegExp(`^[${letters}]`),
        label_wrapinspection: true,
        highSurrogateRex: /[\uD800-\uDBFF]/,
        lowSurrogateRex: /[\uDC00-\uDFFF]/,
        _safeSubstring (text: string, start: number, end?: number) {
            let to = end;
            if (end !== undefined) {
                if (end - 1 !== start) { if (this.highSurrogateRex.test(text[end - 1])) to = end - 1; } else if (this.highSurrogateRex.test(text[start])) to = end + 1;
            }
            return text.substring(this.lowSurrogateRex.test(text[start]) ? start - 1 : start, to);
        },
    };
})();
if (cclegacy && !(cclegacy as any).textUtils) (cclegacy as any).textUtils = legacyTextUtils;

const legacyFragmentText = (() => {
    const rules = legacyTextUtils;
    const cut = (text: string, start: number, end?: number): string => rules._safeSubstring(text, start, end);
    const trimStart = (text: string) => text.replace(/^\s+/, '');
    return (source: string, sourceWidth: number, maxWidth: number, measure: (text: string) => number): string[] => {
        const lines: string[] = [];
        let text = source, allWidth = sourceWidth;
        while (allWidth > maxWidth && text.length > 1) {
            let length = text.length * (maxWidth / allWidth) | 0;
            let rest = cut(text, length);
            let width = allWidth - measure(rest);
            let next = rest;
            let step = 0;
            for (let i = 0; width > maxWidth && i < 10; i++) {
                length = length * (maxWidth / width) | 0;
                rest = cut(text, length);
                width = allWidth - measure(rest);
            }
            for (let i = 0; width <= maxWidth && i < 10; i++) {
                if (rest) {
                    const found = rules.label_wordRex.exec(rest);
                    step = found ? found[0].length : 1;
                    next = rest;
                }
                length += step;
                rest = cut(text, length);
                width = allWidth - measure(rest);
            }
            length -= step;
            if (length === 0) { length = 1; next = cut(text, 1); } else if (length === 1 && rules.highSurrogateRex.test(text[0])) { length = 2; next = cut(text, 2); }
            let line = cut(text, 0, length);
            const back = (found: RegExpExecArray | null) => { length = Math.max(length - (found ? found[0].length : 0), 1); next = cut(text, length); line = cut(text, 0, length); };
            if (rules.label_wrapinspection && rules.label_symbolRex.test(next || rest)) back(rules.label_lastWordRex.exec(line));
            if (rules.label_firstEnglish.test(next)) {
                const found = rules.label_lastEnglish.exec(line);
                if (found && line !== found[0]) back(found);
            }
            if ((next || rest).length >= text.length) break; // 2.x never returned here (a pair of emoji in a very narrow text)
            if (lines.length > 0) line = trimStart(line);
            if (line.length > 0 || lines.length === 0) lines.push(line);
            text = next || rest;
            allWidth = measure(text);
        }
        if (lines.length === 0) return [text];
        text = trimStart(text);
        if (text.length > 0) lines.push(text);
        return lines;
    };
})();

(() => {
    const proto: any = RichText && RichText.prototype;
    if (!proto || proto.__legacyLineBreaks || typeof proto._updateRichTextWithMaxWidth !== 'function' || typeof proto._measureText !== 'function') return;
    const widthOf = (segment: any) => segment.node.getComponent(UITransform).contentSize.width;
    proto._updateRichTextWithMaxWidth = function (this: any, labelString: string, labelWidth: number, styleIndex: number) {
        let text = labelString, width = labelWidth;
        if (this._lineOffsetX > 0 && width + this._lineOffsetX > this._maxWidth) {
            // Fill the line the previous text (other colour, size...) began.
            let start = 0;
            while (this._lineOffsetX <= this._maxWidth) {
                const length = this._getFirstWordLen(text, start, text.length);
                const wordWidth = this._measureText(styleIndex, text.substr(start, length));
                if (this._lineOffsetX + wordWidth <= this._maxWidth) {
                    this._lineOffsetX += wordWidth;
                    start += length;
                } else {
                    if (start > 0) {
                        this._addLabelSegment(text.substr(0, start), styleIndex);
                        text = text.substr(start);
                        width = this._measureText(styleIndex, text);
                    }
                    this._updateLineInfo();
                    break;
                }
            }
        }
        if (width <= this._maxWidth) {
            this._lineOffsetX += width;
            this._addLabelSegment(text, styleIndex);
            return;
        }
        const lines = legacyFragmentText(text, width, this._maxWidth, this._measureText(styleIndex));
        lines.forEach((line, i) => {
            this._lineOffsetX += widthOf(this._addLabelSegment(line, styleIndex));
            if (i < lines.length - 1) this._updateLineInfo();
        });
    };
    proto.__legacyLineBreaks = true;
})();

// The same line breaks for wrapped labels. The engine asks its own text processing for the lines, so the 2.x ones
// replace them where the result is stored; the 2.x font size of a SHRINK label (it depends on them) is set before.
(() => {
    const manager: any = Label && (Label as any).Assembler;
    const ttf = manager && typeof manager.getAssembler === 'function' ? manager.getAssembler({ cacheMode: 0 }) : null;
    if (!ttf || typeof ttf.updateProcessingData !== 'function' || ttf.__legacyLineBreaks) return;
    const CLAMP = 1, SHRINK = 2;
    const update = ttf.updateProcessingData;
    const storeLines = (output: any) => {
        let lines = output.parsedString;
        Object.defineProperty(output, 'parsedString', { configurable: true, enumerable: true, get: () => lines, set (next: string[]) { lines = output.__legacyLines || next; } });
    };
    ttf.updateProcessingData = function (this: any, style: any, layout: any, output: any, render: any, label: any, transform: any) {
        update.call(this, style, layout, output, render, label, transform);
        output.__legacyLines = null;
        const context = label.assemblerData && label.assemblerData.context;
        const { width, height } = output.nodeContentSize;
        const paragraphs = String(label.string).split('\n');
        if (!layout.wrapping || !context || !(width > 0) || !(height >= 0) || !paragraphs.some((text) => text.length > 1)) return;
        const family = this._updateFontFamily(label);
        const linesAt = (size: number) => {
            context.font = `${style.isItalic ? 'italic ' : ''}${style.isBold ? 'bold ' : ''}${size}px ${family}`;
            const measure = (text: string) => context.measureText(text).width;
            return ([] as string[]).concat(...paragraphs.map((text) => legacyFragmentText(text, measure(text), width, measure)));
        };
        if (layout.overFlow === SHRINK) {
            const { fontSize } = style, { lineHeight } = layout;
            const lineAt = (size: number) => (lineHeight === 0 ? size : lineHeight * size / fontSize) | 0; // 2.x: whole pixels
            let size = 0;
            for (let high = fontSize + 1 | 0; size < high;) {
                const middle = (size + high + 1) >> 1;
                if (linesAt(middle).length * lineAt(middle) > height) high = middle - 1; else size = middle;
            }
            if (size <= 0) return;
            if (lineHeight !== 0) layout.lineHeight = lineAt(size);
            style.fontSize = size;
            layout.overFlow = CLAMP;
        }
        const lines = linesAt(style.fontSize);
        if (!output.__legacyStore) { output.__legacyStore = true; storeLines(output); }
        output.__legacyLines = lines;
    };
    ttf.__legacyLineBreaks = true;
})();

// Creator 1.x baked canvas labels with browser top/middle/bottom baselines and whole-pixel
// line heights. Preserve that texture geometry so Widgets anchor to the same text bounds.
(() => {
    const manager: any = Label && (Label as any).Assembler;
    const ttf = manager && typeof manager.getAssembler === 'function' ? manager.getAssembler({ cacheMode: 0 }) : null;
    if (!ttf || typeof ttf.updateRenderData !== 'function' || typeof ttf.updateProcessingData !== 'function') return;
    const update = ttf.updateRenderData;
    const process = ttf.updateProcessingData;
    const usesCreator1Canvas = (label: any) => (game as any).__legacyCreator1Ttf
        && !label.isItalic && !label.enableShadow && !label.isUnderline && label.node.name !== 'RICHTEXT_CHILD';

    ttf.updateProcessingData = function (this: any, style: any, layout: any, output: any, render: any, label: any, transform: any) {
        process.call(this, style, layout, output, render, label, transform);
        if (usesCreator1Canvas(label)) style.fontScale = 1;
    };
    ttf.updateRenderData = function (this: any, label: any) {
        const context = label.assemblerData?.context;
        if (!label.renderData?.vertDirty || !context || !usesCreator1Canvas(label)) {
            return update.call(this, label);
        }
        const clear = context.clearRect, fill = context.fillText, stroke = context.strokeText;
        let x = 0, y = 0, lineHeight = 0, engineLineHeight = 0;
        let firstEngineY: number | undefined;
        context.clearRect = function () {
            const style = label.textStyle, layout = label.textLayout, data = label.textLayoutData;
            const lines = data.parsedString.length;
            engineLineHeight = layout.lineHeight ? layout.lineHeight * style.actualFontSize / style.fontSize : style.actualFontSize;
            lineHeight = Math.floor(engineLineHeight);
            const { canvasSize, nodeContentSize } = data;
            if (layout.overFlow === Label.Overflow.NONE || layout.overFlow === Label.Overflow.RESIZE_HEIGHT) {
                if (layout.overFlow === Label.Overflow.NONE) {
                    canvasSize.width = nodeContentSize.width = Math.max(1, Math.round(canvasSize.width));
                }
                canvasSize.height = nodeContentSize.height = Math.max(1, lines * lineHeight);
                context.canvas.width = canvasSize.width;
                context.canvas.height = canvasSize.height;
            }
            const { width, height } = canvasSize;
            const margin = style.isOutlined ? style.outlineWidth : 0;
            const lastLineOffset = (lines - 1) * lineHeight;
            x = layout.horizontalAlign === 2 ? width - margin : layout.horizontalAlign === 1 ? width / 2 : margin;
            y = layout.verticalAlign === 2 ? height - lastLineOffset : layout.verticalAlign === 1 ? (height - lastLineOffset) / 2 : 0;
            context.textAlign = ['left', 'center', 'right'][layout.horizontalAlign];
            context.textBaseline = ['top', 'middle', 'bottom'][layout.verticalAlign];
            return clear.call(context, 0, 0, width, height);
        };
        const draw = (method: Function) => (text: string, _x: number, engineY: number) => {
            firstEngineY ??= engineY;
            const line = engineLineHeight ? Math.round((engineY - firstEngineY) / engineLineHeight) : 0;
            return method.call(context, text, x, y + line * lineHeight);
        };
        context.fillText = draw(fill);
        context.strokeText = draw(stroke);
        try {
            return update.call(this, label);
        } finally {
            context.clearRect = clear;
            context.fillText = fill;
            context.strokeText = stroke;
        }
    };
})();

// 2.x window-resize widgets aligned before a co-located container layout resized its node.
// In 3.x a layout can run first (for example on a sibling-order change), shifting the widget by half
// the size delta when alignment runs later. Resolve a pending alignment before that layout pass.
(() => {
    const proto = Layout?.prototype;
    const updateLayout = proto?.updateLayout;
    if (typeof updateLayout !== 'function' || !Widget?.AlignMode) return;
    proto.updateLayout = function (this: Layout, force = false) {
        if (this.resizeMode === Layout.ResizeMode.CONTAINER && (force || (this as any)._layoutDirty)) {
            const widget = this.node.getComponent(Widget);
            if (widget?.enabledInHierarchy && widget._dirty && widget.alignMode === Widget.AlignMode.ON_WINDOW_RESIZE) {
                widget.updateAlignment();
                widget._dirty = false;
            }
        }
        return updateLayout.call(this, force);
    };
})();

// 2.x GRID layouts measured the anchor of a child from the side the rows (columns) start at, 3.x from the other
// side: children whose anchor is not in the middle, and the container that follows them, came out shifted.
(() => {
    const proto: any = Layout && Layout.prototype;
    if (!proto || proto.__legacyGridAnchor) return;
    const patch = (method: string, walk: string, anchor: 'anchorX' | 'anchorY', size: 'width' | 'height', scale: 'x' | 'y') => {
        const original = proto[method], step = proto[walk];
        if (typeof original !== 'function' || typeof step !== 'function') return;
        proto[method] = function (this: any, layoutAnchor: any, layoutSize: any) {
            const children: any[] = this._usefulLayoutObj || [];
            if (children.every((child) => child[anchor] === 0.5)) { original.call(this, layoutAnchor, layoutSize); return; }
            const vertical = scale === 'y';
            const [before, after] = vertical ? [this._paddingTop, this._paddingBottom] : [this._paddingLeft, this._paddingRight];
            const backwards = vertical ? this._verticalDirection === 1 : this._horizontalDirection === 1; // from the top, from the right
            const [padding, endPadding] = vertical === backwards ? [before, after] : [after, before];
            const sign = backwards ? -1 : 1;
            const base = layoutAnchor[scale];
            let total = layoutSize[size], reach = 0, line = NaN, largest = 0, largestAnchor = 0;
            const position = (child: any, transform: any, offset: number) => {
                const length = transform[size] * this._getUsedScaleValue(child.scale[scale]);
                if (offset !== line) { line = offset; largest = 0; }
                if (length >= largest) { largest = length; largestAnchor = transform[anchor]; }
                const at = offset + transform[anchor] * length + padding;
                reach = Math.max(reach, at + largest * largestAnchor + endPadding);
                return (backwards ? 1 - base : -base) * total + sign * at;
            };
            const across = vertical ? layoutSize.width : layoutSize.height;
            const fit = this._resizeMode === 1; // CONTAINER
            if (fit) { step.call(this, across, true, position, false); total = reach; }
            step.call(this, across, true, position, true);
            if (fit) this.node.getComponent(UITransform).setContentSize(vertical ? across : total, vertical ? total : across);
        };
    };
    patch('_doLayoutGridAxisHorizontal', '_doLayoutHorizontally', 'anchorY', 'height', 'y');
    patch('_doLayoutGridAxisVertical', '_doLayoutVertically', 'anchorX', 'width', 'x');
    proto.__legacyGridAnchor = true;
})();

// 2.x EditBox kept showing the placeholder while the empty box has the focus; 3.x leaves the DOM input blank.
(() => {
    const proto: any = EditBox && EditBox.prototype;
    if (!proto || proto.__legacyPlaceholder || typeof proto._hideLabels !== 'function') return;
    const hideLabels = proto._hideLabels;
    proto._hideLabels = function (this: any) {
        hideLabels.call(this);
        const input = this._impl && this._impl._edTxt;
        if (input) input.placeholder = this.placeholder;
    };
    proto.__legacyPlaceholder = true;
})();

// 2.x RigidBody.getWorldPosition / getWorldRotation (3.x reads them from the node). A body that is off or
// removed (removeComponent, still found until the end of the frame) had no box2d body: 2.x answered 0.
(() => {
    const proto: any = RigidBody2D && RigidBody2D.prototype;
    if (!proto) return;
    const hasBody = (body: any) => body.enabledInHierarchy !== false && isValid(body, true);
    if (!proto.getWorldPosition) {
        proto.getWorldPosition = function (this: any, out?: Vec2) {
            const to = out || new Vec2();
            if (!hasBody(this)) return to;
            const p = this.node.worldPosition;
            return to.set(p.x, p.y);
        };
    }
    if (!proto.getWorldRotation) {
        proto.getWorldRotation = function (this: any) { return hasBody(this) ? -this.node.angle : 0; };
    }
})();

// 2.x attachDebugDrawToCamera / detachDebugDrawFromCamera (physics or collision manager):
// 3.x physics debug drawing is not tied to a camera.
(() => {
    const protos: any[] = [PhysicsSystem2D && PhysicsSystem2D.prototype, (cclegacy as any).CollisionManager && (cclegacy as any).CollisionManager.prototype];
    for (const proto of protos) {
        if (!proto) continue;
        if (!proto.attachDebugDrawToCamera) proto.attachDebugDrawToCamera = function () { };
        if (!proto.detachDebugDrawFromCamera) proto.detachDebugDrawFromCamera = function () { };
    }
})();

// 2.x cc.game.groupList (group names by index; node.groupIndex indexes it): group i is the
// layer 1 << i, named in the project layers (index 0 is 'default').
(() => {
    const g: any = game;
    if (!g || 'groupList' in g) return;
    Object.defineProperty(g, 'groupList', {
        configurable: true,
        get () {
            if (Array.isArray(g.__legacyGroupList)) return g.__legacyGroupList;
            const list = ['default'];
            for (let i = 1; i < 20; i++) {
                const name = Layers.layerToName(i);
                list[i] = name || '';
            }
            while (list.length > 1 && !list[list.length - 1]) list.pop();
            return list;
        },
    });
})();
