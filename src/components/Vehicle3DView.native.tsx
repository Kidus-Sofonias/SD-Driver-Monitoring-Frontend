import { VehicleVisualization, type VehicleCategory } from "./VehicleVisualization";

/**
 * Native fallback for Vehicle3DView. The full three.js scene lives in
 * Vehicle3DView.web.tsx — on native (no WebGL context without expo-gl) we
 * render the SVG physics vehicle instead, with the identical prop contract.
 */

export type { VehicleCategory };

export function Vehicle3DView(props: {
  category?: VehicleCategory;
  speedMps?: number | null;
  longitudinalAccel?: number | null;
  lateralAccel?: number | null;
  verticalAccel?: number | null;
  criticalStamp?: number;
  width?: number;
  showHud?: boolean;
  paused?: boolean;
  interactive?: boolean;
}) {
  return <VehicleVisualization {...props} />;
}
