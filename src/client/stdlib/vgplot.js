import * as vgplot from "npm:@uwdata/vgplot";
import {getVgplotTheme, isAutoApplyEnabled, subscribeToChartTheme} from "observablehq:stdlib/chartTheme";
import {getDefaultClient} from "observablehq:stdlib/duckdb";

export default async function vg() {
  const coordinator = new vgplot.Coordinator();
  const api = vgplot.createAPIContext({coordinator});
  const duckdb = (await getDefaultClient())._db;
  coordinator.databaseConnector(vgplot.wasmConnector({duckdb}));

  if (isAutoApplyEnabled()) {
    const theme = getVgplotTheme();
    if (Object.keys(theme).length > 0) {
      api.theme = theme;
    }
  }

  subscribeToChartTheme((theme) => {
    if (isAutoApplyEnabled() && api.theme) {
      api.theme = {...api.theme, ...theme};
    }
  });

  return api;
}

export {getVgplotTheme, isAutoApplyEnabled};
