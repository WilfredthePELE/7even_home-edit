declare module 'marzipano' {
  export class Viewer {
    constructor(el: HTMLElement, opts?: any);
    createScene(opts: any): Scene;
    destroy(): void;
    container(): HTMLElement;
  }
  export class Scene {
    switchTo(opts?: any): void;
    view(): View;
    hide(): void;
    show(): void;
    destroy(): void;
  }
  export class View {
    setYaw(yaw: number): void;
    setPitch(pitch: number): void;
    setFov(fov: number): void;
    setLimits(limits: any): void;
  }
  export class RectilinearView {
    constructor(params: any, limiter?: any);
    static limit: {
      traditional(minFov: number, maxFov: number, yawRange?: number, pitchRange?: number): any;
      unlimited(): any;
    };
  }
  export class EquirectGeometry {
    constructor(options: any[]);
  }
  export class ImageUrlSource {
    static fromString(url: string, opts?: any): any;
  }
  export class MultiResSource {
    static fromURL(url: string, opts?: any): any;
  }
  export class CubemapSource {
    static fromImage(images: any, opts?: any): any;
  }
  export class CubeGeometry {
    constructor(options: any[]);
  }
  export class FlatView {
    constructor(params: any, limiter?: any);
    static limit: {
      traditional(w: number, h: number, fov?: number): any;
    };
  }
}
