/** One value of a chart: what it is called, how much of it there is, and the colour of its mark. */
export interface ChartDatum {
  readonly label: string;
  readonly value: number;
  /** Any CSS colour, usually a token: `var(--tms-color-success)`. */
  readonly color: string;
}

/** The words above the columns of a chart's hidden data table, in the language on screen. */
export interface ChartTableHeaders {
  /** The column that names each value: "Status". */
  readonly label: string;
  /** The column of the values: "Tasks". */
  readonly value: string;
  /** The column of each value's share of the whole, for the charts that show one: "Share". */
  readonly share?: string;
}
