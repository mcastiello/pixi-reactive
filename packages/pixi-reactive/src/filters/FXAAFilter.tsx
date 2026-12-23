import * as PIXI from 'pixi.js';
import React from 'react';
import { PropsContext } from '../contexts';
import { useFilter, usePropsContext } from '../hooks';
import { AbstractFilterProps } from '../props';
import PixiFilter from './PixiFilter';

const vertex = `
in vec2 aPosition;
out vec2 vTextureCoord;
uniform vec4 uInputSize;
uniform vec4 uOutputFrame;
uniform vec4 uOutputTexture;

void main() {
  vec2 position = aPosition * uOutputFrame.zw + uOutputFrame.xy;
  position.x = position.x * (2.0 / uOutputTexture.x) - 1.0;
  position.y = position.y * (2.0 * uOutputTexture.z / uOutputTexture.y) - uOutputTexture.z;
  gl_Position = vec4(position, 0.0, 1.0);
  vTextureCoord = aPosition * (uOutputFrame.zw * uInputSize.zw);
}`;

const fragment = `
/*
 * FXAA adapted from the implementation shipped by @pixi/filter-fxaa (MIT).
 * Copyright (c) 2011 by Armin Ronacher. Some rights reserved.
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions are met:
 * - Redistributions of source code must retain the above copyright notice,
 *   this list of conditions and the following disclaimer.
 * - Redistributions in binary form must reproduce the above copyright notice,
 *   this list of conditions and the following disclaimer in the documentation
 *   and/or other materials provided with the distribution.
 * - The names of the contributors may not be used to endorse or promote
 *   products derived from this software without specific prior written permission.
 *
 * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
 * AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
 * IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE
 * ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT OWNER OR CONTRIBUTORS BE
 * LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR
 * CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF
 * SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS
 * INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN
 * CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE)
 * ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE
 * POSSIBILITY OF SUCH DAMAGE.
 */

in vec2 vTextureCoord;
out vec4 finalColor;
uniform sampler2D uTexture;
uniform vec4 uInputPixel;
uniform vec4 uInputClamp;

vec4 samplePixel(vec2 uv) {
  return texture(uTexture, clamp(uv, uInputClamp.xy, uInputClamp.zw));
}

void main() {
  vec2 uv = vTextureCoord;
  vec2 pixel = uInputPixel.zw;
  vec3 luma = vec3(0.299, 0.587, 0.114);
  vec4 center = samplePixel(uv);
  float nw = dot(samplePixel(uv + pixel * vec2(-1.0, -1.0)).rgb, luma);
  float ne = dot(samplePixel(uv + pixel * vec2(1.0, -1.0)).rgb, luma);
  float sw = dot(samplePixel(uv + pixel * vec2(-1.0, 1.0)).rgb, luma);
  float se = dot(samplePixel(uv + pixel * vec2(1.0, 1.0)).rgb, luma);
  float centerLuma = dot(center.rgb, luma);
  float minLuma = min(centerLuma, min(min(nw, ne), min(sw, se)));
  float maxLuma = max(centerLuma, max(max(nw, ne), max(sw, se)));

  vec2 direction = vec2(sw + se - nw - ne, nw + sw - ne - se);
  float reduction = max((nw + ne + sw + se) * (0.25 / 8.0), 1.0 / 128.0);
  direction /= min(abs(direction.x), abs(direction.y)) + reduction;
  direction = clamp(direction, vec2(-8.0), vec2(8.0)) * pixel;

  vec3 nearColor = 0.5 * (samplePixel(uv - direction / 6.0).rgb + samplePixel(uv + direction / 6.0).rgb);
  vec3 farColor = 0.5 * nearColor + 0.25 * (
    samplePixel(uv - 0.5 * direction).rgb + samplePixel(uv + 0.5 * direction).rgb
  );
  float farLuma = dot(farColor, luma);
  finalColor = vec4(farLuma < minLuma || farLuma > maxLuma ? nearColor : farColor, center.a);
}`;

/** Applies a WebGL fast approximate anti-aliasing pass to smooth edges in the enclosing display object's output. */
const FXAAFilter: React.FC<React.PropsWithChildren<AbstractFilterProps>> = ({ children, ...props }) => {
  const propsContext = usePropsContext<AbstractFilterProps>(props);
  const filter = useFilter(/** Creates the WebGL filter from the FXAA shader sources. */ () => new PIXI.Filter({
    glProgram: PIXI.GlProgram.from({ vertex, fragment, name: 'pixi-reactive-fxaa' }),
    resources: {},
  }));

  return (
    <PropsContext.Provider value={propsContext}>
      <PixiFilter item={filter} {...propsContext.properties}>
        {children}
      </PixiFilter>
    </PropsContext.Provider>
  );
};

export default FXAAFilter;
