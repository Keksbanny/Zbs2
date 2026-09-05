import React from "react";
import { NatalChartResult } from "../types";
import { HouseConnectionsBlock } from "./HouseConnectionsBlock";
import { BinhuContent } from "./BinhuContent";

interface BinhuTableProps {
  chart: NatalChartResult;
}

export const BinhuTable: React.FC<BinhuTableProps> = ({ chart }) => {
  return (
    <div className="space-y-4">
      <BinhuContent chart={chart} />
      <HouseConnectionsBlock chart={chart} />
    </div>
  );
};


