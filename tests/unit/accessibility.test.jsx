import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import axe from 'axe-core';
import ImageUploader from '../../src/components/ImageUploader';
import Sidebar from '../../src/components/Sidebar';

describe('Accessibility (axe-core)', () => {
  it('ImageUploader has no critical or serious axe violations', async () => {
    const { container } = render(
      <ImageUploader
        selectedFile={null}
        previewUrl={null}
        onSelectFile={vi.fn()}
        onRemoveFile={vi.fn()}
        latitude="13.0827"
        longitude="80.2707"
        onChangeLat={vi.fn()}
        onChangeLng={vi.fn()}
        contextNote=""
        onChangeContextNote={vi.fn()}
        onAnalyze={vi.fn()}
        isProcessing={false}
        error={null}
        visibleObjects={[]}
      />
    );
    const results = await axe.run(container);
    const serious = results.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious'
    );
    expect(serious).toEqual([]);
  });

  it('Sidebar has no critical or serious axe violations', async () => {
    const { container } = render(
      <Sidebar
        activePage="overview"
        onSelectPage={vi.fn()}
        dataMode="demo"
        isOpenMobile={false}
        onCloseMobile={vi.fn()}
        liveCount={0}
      />
    );
    const results = await axe.run(container);
    const serious = results.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious'
    );
    expect(serious).toEqual([]);
  });
});
