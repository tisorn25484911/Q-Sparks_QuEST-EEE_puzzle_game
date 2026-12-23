// Liquid metal: a mirror-finish physical material whose surface is pushed along its normals by moving
// simplex noise, with normals rebuilt from neighbouring samples (the usual "T-1000" chrome-blob recipe).
import * as THREE from 'three';
import { SNOISE } from './core.js';

export function liquidMetal(env, o = {}) {
  const m = new THREE.MeshPhysicalMaterial({color: o.color || 0xD9DEE2, metalness: 1, roughness: o.roughness ?? 0.07, envMap: env, envMapIntensity: o.envMapIntensity ?? 1.6, clearcoat: 1, clearcoatRoughness: 0.04});
  const u = m.userData.u = {uTime: {value: 0}, uAmp: {value: o.amp ?? 0.0045}, uFreq: {value: o.freq ?? 11}, uFlow: {value: 1}};
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        uniform float uTime, uAmp, uFreq, uFlow;
        ${SNOISE}
        float lmDisp(vec3 p){ vec3 q = p * uFreq; return uAmp * (snoise(q + vec3(0.0, uTime * 0.42 * uFlow, uTime * 0.15)) + 0.45 * snoise(q * 2.3 - vec3(uTime * 0.6 * uFlow))); }`)
      .replace('#include <beginnormal_vertex>', `
        vec3 objectNormal = vec3(normal);
        vec3 lmA = normalize(abs(objectNormal.y) < 0.98 ? cross(objectNormal, vec3(0.0, 1.0, 0.0)) : cross(objectNormal, vec3(1.0, 0.0, 0.0)));
        vec3 lmB = cross(objectNormal, lmA);
        float lmE = 0.003;
        vec3 lm0 = position + objectNormal * lmDisp(position);
        vec3 lm1 = position + lmA * lmE; lm1 += objectNormal * lmDisp(lm1);
        vec3 lm2 = position + lmB * lmE; lm2 += objectNormal * lmDisp(lm2);
        objectNormal = normalize(cross(lm1 - lm0, lm2 - lm0));
        #ifdef USE_TANGENT
          vec3 objectTangent = vec3(tangent.xyz);
        #endif`)
      .replace('#include <begin_vertex>', 'vec3 transformed = lm0;');
  };
  m.customProgramCacheKey = () => 'liquid-metal';
  return m;
}

// A disc of the same metal in the pillar's crown: rings spread from the centre while the capsule rises.
export function metalPool(env) {
  const m = new THREE.MeshPhysicalMaterial({color: 0xCFD5DA, metalness: 1, roughness: 0.06, envMap: env, envMapIntensity: 1.5, clearcoat: 1, clearcoatRoughness: 0.05});
  const u = m.userData.u = {uTime: {value: 0}, uWave: {value: 0}, uHole: {value: 0}};
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        uniform float uTime, uWave, uHole;
        float poolH(vec2 p){
          float r = length(p);
          float w = sin(r * 120.0 - uTime * 9.0) * exp(-r * 9.0) * uWave * 0.004;
          float lift = uHole * 0.012 * exp(-pow(r / 0.11, 2.0));
          return w + lift;
        }`)
      .replace('#include <beginnormal_vertex>', `
        float pe = 0.002;
        float ph = poolH(position.xy);
        vec3 objectNormal = normalize(vec3(-(poolH(position.xy + vec2(pe, 0.0)) - ph) / pe, -(poolH(position.xy + vec2(0.0, pe)) - ph) / pe, 1.0));
        #ifdef USE_TANGENT
          vec3 objectTangent = vec3(tangent.xyz);
        #endif`)
      .replace('#include <begin_vertex>', 'vec3 transformed = vec3(position.xy, position.z + ph);');
  };
  m.customProgramCacheKey = () => 'metal-pool';
  return m;
}
