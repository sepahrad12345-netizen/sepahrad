// شیدر سبک برای گوشی: همان ظاهر با نمونه‌برداری کمتر. پیش از ساخت اولین متریال صدا زده می‌شود
import { ShaderChunk as C } from 'three';
export function lite() {
  const sub = (k, a, b) => { if (!C[k].includes(a)) { console.warn('lite: ' + k); return; } C[k] = C[k].replace(a, () => b); };
  // سطح‌های زبر بازتاب واضح ندارند؛ همان نور محیط یک بار خوانده می‌شود
  sub('envmap_physical_pars_fragment', 'vec3 getIBLIrradiance(', 'vec3 lIrr;\n\tvec3 getIBLIrradiance(');
  sub('envmap_physical_pars_fragment', 'return PI * envMapColor.rgb * envMapIntensity;', 'lIrr = envMapColor.rgb * envMapIntensity; return PI * lIrr;');
  sub('envmap_physical_pars_fragment', 'vec3 reflectVec = reflect( - viewDir, normal );', 'if ( roughness > .62 ) return lIrr;\n\t\t\tvec3 reflectVec = reflect( - viewDir, normal );');
  // چراغی که به این نقطه نمی‌رسد حساب نمی‌شود
  if (C.lights_fragment_begin.includes('RE_Direct( directLight,')) C.lights_fragment_begin = C.lights_fragment_begin.replaceAll('RE_Direct( directLight,', 'if ( directLight.color.r + directLight.color.g + directLight.color.b > .002 && dot( geometryNormal, directLight.direction ) > 0. ) RE_Direct( directLight,'); else console.warn('lite: lights');
  // زبری و فلزی بودن در یک عکس‌اند؛ دو بار خوانده نمی‌شود
  sub('metalnessmap_fragment', 'vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );', '#ifdef USE_ROUGHNESSMAP\n\t\tvec4 texelMetalness = texelRoughness;\n\t#else\n\t\tvec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );\n\t#endif');
  // سایه‌ی نرم با ۵ نمونه به جای ۱۷
  const k = 'shadowmap_pars_fragment', s = C[k], a = s.indexOf('#if defined( SHADOWMAP_TYPE_PCF )'), b = s.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )', a);
  if (a > 0 && b > a) C[k] = s.slice(0, a) + `#if defined( SHADOWMAP_TYPE_PCF )
			vec2 e = vec2( .9 ) / shadowMapSize;
			shadow = ( texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z ) + texture2DCompare( shadowMap, shadowCoord.xy + e, shadowCoord.z ) + texture2DCompare( shadowMap, shadowCoord.xy - e, shadowCoord.z ) + texture2DCompare( shadowMap, shadowCoord.xy + vec2( e.x, - e.y ), shadowCoord.z ) + texture2DCompare( shadowMap, shadowCoord.xy + vec2( - e.x, e.y ), shadowCoord.z ) ) * .2;
		` + s.slice(b); else console.warn('lite: shadow');
}
