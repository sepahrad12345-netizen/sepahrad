// شیدر سبک برای گوشی: همان ظاهر با نمونه‌برداری کمتر. پیش از ساخت اولین متریال صدا زده می‌شود
import { ShaderChunk as C } from 'three';
export const AMB = {"day":[[0.3422,0.3732,0.4616],[-0.0815,-0.0956,-0.1244],[0.0741,0.1168,0.24],[0.0889,0.1075,0.1459],[-0.1172,-0.1317,-0.1664],[0.1251,0.1463,0.1955],[-0.076,-0.0875,-0.1139],[0.0058,0.0041,0.0014],[0.0392,0.0353,0.036]],"night":[[0.0730,0.0755,0.1400],[-0.0088,-0.0066,-0.0103],[0.0034,0.0061,0.0408],[0.0057,0.0049,0.0065],[-0.0134,-0.0097,-0.0159],[0.0088,0.0071,0.0101],[-0.0094,-0.0082,-0.0109],[-0.0008,-0.0004,-0.0005],[-0.030,-0.0235,-0.0420]]};
export function lite() {
  const sub = (k, a, b) => { if (!C[k].includes(a)) { console.warn('lite: ' + k); return; } C[k] = C[k].replace(a, () => b); };
  // نور محیط از قبل برای روز و شب حساب شده (AMB) و با LightProbe می‌آید؛ به جای خواندن نقشه‌ی محیط برای هر پیکسل
  const L = C.lights_pars_begin, a0 = L.indexOf('vec3 result = shCoefficients[ 0 ]'), a1 = L.indexOf('return result;', a0); if (a0 > 0) C.lights_pars_begin = 'vec3 lIrr;\n' + L.slice(0, a0) + 'vec3 result = shCoefficients[0] + shCoefficients[1] * x + shCoefficients[2] * y + shCoefficients[3] * z + shCoefficients[4] * ( x * y ) + shCoefficients[5] * ( y * z ) + shCoefficients[6] * ( z * x ) + shCoefficients[7] * ( x * x - z * z ) + shCoefficients[8] * ( y * y );\n\tresult = max( result, vec3( 0. ) ) * 3.14159265;\n\t' + L.slice(a1); else console.warn('lite: probe');
  sub('lights_fragment_maps', 'iblIrradiance += getIBLIrradiance( geometryNormal );', '');
  // بازتاب فقط برای سطح‌های براق (ماشین، شیشه، سنگ صیقلی)
  sub('lights_fragment_maps', 'radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );', 'lIrr = irradiance * RECIPROCAL_PI; if ( material.roughness > .5 ) radiance += lIrr; else radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );');
  const q = 'lights_physical_pars_fragment'; sub(q, 'reflectedLight.directSpecular += irradiance * BRDF_GGX(', 'if ( material.roughness < .6 ) reflectedLight.directSpecular += irradiance * BRDF_GGX(');
  { const s = C[q], a = s.indexOf('vec3 singleScattering = vec3( 0.0 );', s.indexOf('void RE_IndirectSpecular_Physical')), b = s.indexOf('}\n#define RE_Direct', a); if (a > 0 && b > a) C[q] = s.slice(0, a) + '#ifdef USE_CLEARCOAT\n' + s.slice(a, b) + '\n#else\nfloat fz = 1. - saturate( dot( geometryNormal, geometryViewDir ) ); fz *= fz; fz *= fz; reflectedLight.indirectSpecular += radiance * ( material.specularColor * ( 1. - .4 * material.roughness ) + fz * .4 * ( 1. - material.roughness ) * ( 1. - material.roughness ) );\n#endif\n' + s.slice(b); else console.warn('lite: spec'); }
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
