import React, { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import {
  BarChartComponent,
  LineChartComponent,
  PieChartComponent,
} from './Charts';

jest.mock('recharts', () => {
  const React = jest.requireActual('react') as typeof import('react');
  const Container = ({
    children,
    label,
    formatter,
  }: {
    children?: React.ReactNode;
    label?: (point: { name: string; value: number }) => string;
    formatter?: (value: number) => string;
  }) => React.createElement(
    'div',
    null,
    label?.({ name: 'Food', value: 25 }),
    formatter?.(25),
    children
  );

  return {
    Bar: Container,
    BarChart: Container,
    CartesianGrid: Container,
    Cell: Container,
    Legend: Container,
    Line: Container,
    LineChart: Container,
    Pie: Container,
    PieChart: Container,
    ResponsiveContainer: Container,
    Tooltip: Container,
    XAxis: Container,
    YAxis: Container,
  };
});

describe('Charts', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it('TC-FRONT-012 renders line, bar, and pie chart titles', () => {
    const data = [{ name: 'Food', value: 25 }];

    act(() => root.render(
      <>
        <LineChartComponent data={data} title="Spending" dataKey="value" />
        <BarChartComponent data={data} title="Income" dataKey="value" />
        <PieChartComponent data={data} title="Categories" dataKey="value" />
      </>
    ));

    expect(Array.from(container.querySelectorAll('h3')).map((heading) => heading.textContent))
      .toEqual(['Spending', 'Income', 'Categories']);
    expect(container.textContent).toContain('Food: $25');
    expect(container.textContent).toContain('$25');
  });
});
