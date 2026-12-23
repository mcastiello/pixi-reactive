import { LoadResourceType, Area, GenericHtmlEventType, RenderingEventType, PointerContextType, ResourceDataType } from '../types';
import { PixiHtmlContainerProps } from './PixiHtmlContainerProps';

export type PixiCanvasProps = RenderingEventType &
  GenericHtmlEventType &
  PixiHtmlContainerProps & {
    className?: string;
    width?: number;
    height?: number;
    retina?: boolean;
    speed?: number;
    background?: number;
    textures?: LoadResourceType;
    filterArea?: Area;
    /** Receives the shared asset map when the canvas's requested resources have finished loading or failed. */
    onAllTexturesLoaded?: (resources: ResourceDataType) => void;
    /** Receives the percentage of requested resources that have loaded or failed. */
    onLoadProgress?: (progress: number) => void;
    /** Receives updated canvas-relative pointer coordinates, hover state, and selection state. */
    onInteractionUpdate?: (props: PointerContextType) => void;
  };
