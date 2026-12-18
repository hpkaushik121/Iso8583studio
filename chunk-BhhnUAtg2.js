var D=`attribute vec2 aPos;void main(){gl_Position=vec4(aPos,0.0,1.0);}`;var H=`
precision highp float;
uniform vec2  uRes;
uniform float uTime;
uniform float uBeamX;
uniform float uEdgeY;
uniform float uCardL;
uniform float uCardR;
uniform float uCardB;
uniform float uCorner;
uniform float uIntensity;
uniform float uSpread;
uniform float uEdgeLight;
uniform float uBeamLen;
uniform float uIntro;
uniform float uAsym;
uniform float uDispersion;
uniform float uSmoke;
uniform float uSpeed;
uniform float uFlow;
uniform float uFlowSpeed;
uniform float uPulse;
uniform float uPulseRate;
uniform float uBalance;
uniform float uSpill;
uniform float uReach;
uniform vec3  uCoreCol;
uniform vec3  uGlowCol;
uniform vec3  uDeepCol;
uniform vec3  uWarmCol;
uniform vec3  uMidCol;
uniform vec3  uBgCol;

vec2 hash2(vec2 p){
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return fract(sin(p) * 43758.5453) * 2.0 - 1.0;
}
float gnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(dot(hash2(i + vec2(0.0,0.0)), f - vec2(0.0,0.0)),
                 dot(hash2(i + vec2(1.0,0.0)), f - vec2(1.0,0.0)), u.x),
             mix(dot(hash2(i + vec2(0.0,1.0)), f - vec2(0.0,1.0)),
                 dot(hash2(i + vec2(1.0,1.0)), f - vec2(1.0,1.0)), u.x), u.y);
}
float fbm(vec2 p){
  float v = 0.0, a = 0.55;
  for (int i = 0; i < 4; i++){
    v += a * gnoise(p);
    p  = mat2(1.7, 1.1, -1.1, 1.7) * p;
    a *= 0.52;
  }
  return v;
}

/* signed distance to the card's rounded rectangle, in width-fraction units.
   Negative inside. Lets the edge glow wrap the real corner. */
float sdRoundRect(vec2 p, vec2 b, float r){
  r = min(r, min(b.x, b.y));
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

/* how much light passes through the beam at height y at time t */
float flowProfile(float y, float t){
  float f1 = gnoise(vec2(3.1, y * 13.0 - t * 1.10));
  float f2 = gnoise(vec2(9.7, y * 31.0 - t * 2.05));
  float v  = 1.0 + uFlow * (0.60 * f1 + 0.30 * f2);
  float head = fract(t * uPulseRate);
  float py   = mix(-0.46, 0.0, head);
  float dy   = (y - py) / 0.040;
  float ty   = (y - py) / 0.150;
  float trav = exp(-dy * dy) + 0.45 * exp(-ty * ty) * step(y, py);
  v += uPulse * 2.4 * trav * (1.0 - smoothstep(-0.02, 0.012, y));
  return max(0.18, v);
}

/* the vertical beam: razor thin, saturated, only above the edge */
float easeOut(float x){ return 1.0 - pow(1.0 - clamp(x, 0.0, 1.0), 3.0); }

float beamCore(vec2 q, float t){
  float shimmer = 1.0 + uFlow * 0.30 * gnoise(vec2(1.7, q.y * 7.0 - t * 0.75));
  float bw   = 0.0018 * shimmer
             * (1.0 + 7.5 * pow(smoothstep(-0.155, 0.006, q.y), 2.2));
  float bxn  = q.x / bw;
  float beam = exp(-bxn * bxn);
  /* the beam has a finite length above the edge, fading out at its top */
  float hb = max(-q.y, 0.0);
  beam *= 1.0 - smoothstep(uBeamLen * 0.40, uBeamLen, hb);
  beam *= mix(0.45, 1.0, smoothstep(uBeamLen, uBeamLen * 0.25, hb));
  beam *= 1.0 - smoothstep(-0.004, 0.030, q.y);
  /* start animation: the leading edge travels down and strikes the card */
  float front = mix(-uBeamLen * 1.20, 0.008,
                    easeOut(clamp(uIntro / 0.62, 0.0, 1.0)));
  beam *= 1.0 - smoothstep(front, front + 0.018, q.y);
  return beam * flowProfile(q.y, t);
}

void lightField(vec2 q, float sh, float ar, vec2 uv,
                out float flare, out float halo,
                out float spillR, out float spillL,
                out float flareT, out float spillTR, out float spillTL,
                out float sheath, out float spillP)
{
  float X = q.x - sh;
  float Y = q.y;

  /* anamorphic flare sheet riding the top edge \u2014 wider to the left */
  float fw  = 0.135 * uSpread * (X < 0.0 ? uAsym : 1.0);
  float fxn = abs(X) / fw;
  float fy1 = Y / 0.0115;
  float fy2 = Y / (0.0115 + 0.022 * fxn);
  float sheet = exp(-pow(fxn, 2.3)) * exp(-fy1 * fy1);
  sheet += 0.20 * exp(-fxn * 1.35) * exp(-fy2 * fy2);
  sheet *= 1.0 - smoothstep(0.003, min(0.030 + 0.10 * fxn, 0.055), Y);
  flareT = clamp(fxn, 0.0, 1.8);

  /* compact bloom + faint atmospheric wash around the contact point */
  float r = length(vec2(X, Y));
  halo = 0.40 / (1.0 + pow(r / 0.026, 2.15)) + 0.030 * exp(-r / 0.060);

  /* bluish sheath hugging the beam on its way up, bounded by the beam's
     own length so it never washes over what sits above the hero image */
  sheath = exp(-pow(abs(X) / 0.021, 1.30))
         * (1.0 - smoothstep(-0.005, 0.030, Y))
         * (1.0 - smoothstep(uBeamLen * 0.45, uBeamLen * 1.30, max(-Y, 0.0)));

  flare = sheet;

  /* light escaping past the card and wrapping its top corners */
  float Yc = (uv.y - uEdgeY) * ar;
  vec2  cmin  = vec2(uCardL, uEdgeY * ar);
  vec2  cmax  = vec2(uCardR, uCardB  * ar);
  vec2  ccen  = (cmin + cmax) * 0.5;
  vec2  chalf = max((cmax - cmin) * 0.5, vec2(0.001));
  vec2  pp    = vec2(uv.x - sh, uv.y * ar) - ccen;
  float d = sdRoundRect(pp, chalf, uCorner);

  float visB  = min(uCardB, 1.0);
  float cardH = max((visB - uEdgeY) * ar, 0.001);
  float wIn   = 0.008 + 0.010 * max(Yc, 0.0);
  float wOut  = 0.011 + 0.070 * max(Yc, 0.0);
  float env   = 1.0 - smoothstep(0.15 * uReach, 0.95 * uReach,
                                 max(Yc, 0.0) / cardH);
  /* the outward offset belongs to the sides, where light pools against a
     vertical edge; along the straight top run it goes to zero, or the band
     and the edge layer read as a pair of parallel lines */
  float inX      = min(uv.x - uCardL, uCardR - uv.x);
  float sideness = 1.0 - smoothstep(uCorner * 0.8, uCorner * 2.6, max(inX, 0.0));
  float dp   = max(d, 0.0) - 0.0089 * sideness;
  float dd   = dp / (dp < 0.0 ? wIn : wOut);
  float wrap = exp(-dd * dd) * env;

  float tw = clamp(max(d, 0.0) / wOut, 0.0, 1.4);
  spillP = clamp(max(d, 0.0) / (0.010 + 0.120 * max(Yc, 0.0)), 0.0, 1.4);

  float side = step(ccen.x, uv.x);
  spillR  = wrap * side;
  spillTR = tw;
  spillL  = wrap * (1.0 - side) * uBalance;
  spillTL = tw;
}

/* white -> periwinkle -> deep blue ramp */
vec3 ramp(float t){
  vec3 c = mix(uCoreCol, uGlowCol, smoothstep(0.10, 0.72, t));
  return mix(c, uDeepCol, smoothstep(0.68, 1.45, t));
}

void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  uv.y = 1.0 - uv.y;
  float ar = uRes.y / uRes.x;
  vec2 q = vec2(uv.x - uBeamX, (uv.y - uEdgeY) * ar);
  float o = 0.0085 * uDispersion;

  float tf   = uTime * uFlowSpeed;
  float core = beamCore(q, tf);

  /* the flare, spill and surface light only exist once the beam lands,
     with a brief overshoot at the moment of impact */
  float dImp  = (uIntro - 0.62) / 0.075;
  float land  = smoothstep(0.58, 1.00, uIntro);
  float flash = exp(-dImp * dImp) * step(0.02, uIntro);

  float headG  = fract(tf * uPulseRate);
  float dHead  = headG - 1.0;
  float arrive = exp(-dHead * dHead / 0.004) + exp(-headG * headG / 0.004);
  float flareGain = 1.0
      + uFlow  * 0.16 * gnoise(vec2(3.1, -tf * 1.10))
      + uPulse * 0.50 * arrive;

  float fR,hR,srR,slR,ftR,trR,tlR,shR;
  float fG,hG,srG,slG,ftG,trG,tlG,shG;
  float fB,hB,srB,slB,ftB,trB,tlB,shB;
  float pR_, pG_, pB_;
  lightField(q,  o,  ar, uv, fR,hR,srR,slR,ftR,trR,tlR,shR,pR_);
  lightField(q,  0.0,ar, uv, fG,hG,srG,slG,ftG,trG,tlG,shG,pG_);
  lightField(q, -o,  ar, uv, fB,hB,srB,slB,ftB,trB,tlB,shB,pB_);

  /* drifting smoke, only visible where the light reaches */
  float t  = uTime * uSpeed;
  vec2  np = vec2(q.x * 2.6, q.y * 2.0);
  float n1 = fbm(np + vec2(t * 0.045, -t * 0.085));
  float n2 = fbm(np * 2.4 + vec2(-t * 0.07, t * 0.035) + 17.0);
  float cloud = 0.5 + 0.9 * n1 + 0.4 * n2;

  float h    = max(-q.y, 0.0);
  float hs   = max(uBeamLen, 0.10) * 1.35;
  float up   = smoothstep(0.0, 0.035, h) * exp(-pow(h / hs, 1.55));
  float lat  = exp(-pow(abs(q.x) / 0.42, 2.0));
  float dark = fbm(np * 0.62 + vec2(t * 0.028, -t * 0.018) + 31.0);
  float shade = 1.0 - 0.72 * smoothstep(-0.02, 0.36, dark);
  float neb  = uSmoke * up * lat * max(cloud, 0.0) * shade;
  float wisp = uSmoke * up * lat * smoothstep(0.62, 1.25, cloud) * shade;
  float mott = 1.0 + uSmoke * 0.85 * (n1 * 0.9 + n2 * 0.5);

  vec3 lin = vec3(0.0);
  lin += uCoreCol * core * 3.4;

  vec3 fl = vec3(fR, fG, fB) * mott * flareGain;
  lin += ramp(ftG) * fl * 2.7 * (land + flash * 0.85);

  vec3 ha = vec3(hR, hG, hB) * mott * mix(1.0, flareGain, 0.55);
  lin += ramp(clamp(length(q) / 0.16, 0.0, 1.3)) * ha * 2.2 * (land + flash * 0.7);

  /* a thin light layer lying along the whole top edge */
  float ey   = q.y / 0.0090;
  float edge = exp(-ey * ey) * (1.0 - smoothstep(0.003, 0.024, q.y));
  float hx   = (uv.x - uCardL) / max(uCardR - uCardL, 0.001);
  edge *= smoothstep(-0.010, 0.055, hx) * smoothstep(1.010, 0.945, hx);
  edge *= uEdgeLight * mott;
  float warmish = exp(-abs(q.x) / 0.18);
  lin += mix(uGlowCol, uCoreCol, warmish) * edge * 0.55 * land;

  float fl2 = 1.0 + 1.9 * (flowProfile(q.y, tf) - 1.0);
  vec3 shv = vec3(shR, shG, shB) * mott * max(fl2, 0.0);
  lin += ramp(clamp(0.82 + abs(q.x) / 0.13, 0.0, 1.3))
       * vec3(0.72, 0.84, 1.40) * shv * 0.30 * land;

  vec3 spR = vec3(srR, srG, srB);
  vec3 spL = vec3(slR, slG, slB);
  float dmix = smoothstep(0.30, 1.05, uDispersion);

  vec3 pR = mix(uWarmCol, uMidCol, smoothstep(0.04, 0.20, pG_));
  pR = mix(pR, ramp(pG_ * 1.35), smoothstep(0.18, 0.50, pG_));
  vec3 coolR = ramp(clamp(0.80 + trG * 0.25, 0.0, 1.3)) * vec3(0.70, 0.66, 1.26);
  vec3 cR2 = mix(coolR, pR, dmix);

  vec3 pL = mix(uWarmCol, uMidCol, smoothstep(0.04, 0.20, pG_));
  pL = mix(pL, ramp(pG_ * 1.35), smoothstep(0.18, 0.50, pG_));
  vec3 coolL = ramp(clamp(0.80 + tlG * 0.25, 0.0, 1.3)) * vec3(0.70, 0.66, 1.26);
  vec3 cL2 = mix(coolL, pL, dmix);
  lin += cR2 * spR * 4.4 * uSpill * land;
  lin += cL2 * spL * 4.4 * uSpill * land;

  vec3 hazeCol = vec3(0.58, 0.66, 0.86);
  vec3 nebCol  = uDeepCol * vec3(0.42, 0.50, 1.35);
  float smokeIn = smoothstep(0.04, 0.55, uIntro);
  lin += hazeCol * neb  * 0.48 * smokeIn;
  lin += nebCol  * wisp * 3.6 * smokeIn;

  lin *= uIntensity;

  vec3 col = vec3(1.0) - exp(-lin);
  col = max(col, uBgCol);

  float dz = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  col += (dz - 0.5) * 2.2 / 255.0;
  gl_FragColor = vec4(col, 1.0);
}
`;var l={radius:12,beamX:.5,intensity:1,spread:.85,edgeLight:0,asym:1,dispersion:.35,smoke:.55,speed:1,flow:.7,flowSpeed:1,pulse:.35,pulseRate:.45,balance:1,spill:.1,reach:.45,beamLength:10,introDuration:1.6};var p={core:`--art-beam-core`,glow:`--blue-hi`,deep:`--blue-deep`,warm:`--amber-hi`,mid:`--teal-hi`};var X=1.5;function O(n){let a=n.trim(),f=a.match(/rgba?\(([^)]+)\)/i);if(f){let e=f[1].split(`,`).map(s=>parseFloat(s));return[(e[0]||0)/255,(e[1]||0)/255,(e[2]||0)/255]}a=a.replace(`#`,``),a.length===3&&(a=a[0]+a[0]+a[1]+a[1]+a[2]+a[2]),a.length===8&&(a=a.slice(0,6));let i=parseInt(a,16);return Number.isNaN(i)?[1,1,1]:[(i>>16&255)/255,(i>>8&255)/255,(i&255)/255]}function Y(n,a,f){let i=n.createShader(a);return n.shaderSource(i,f),n.compileShader(i),n.getShaderParameter(i,n.COMPILE_STATUS)||console.warn(`[PrismBeam]`,n.getShaderInfoLog(i)),i}function W(n,a,f,i){let e=a.getContext(`webgl`,{antialias:!1,alpha:!1,premultipliedAlpha:!1,powerPreference:`high-performance`});if(!e)return null;let s=e.createProgram(),L=Y(e,e.VERTEX_SHADER,D),B=Y(e,e.FRAGMENT_SHADER,H);if(e.attachShader(s,L),e.attachShader(s,B),e.linkProgram(s),!e.getProgramParameter(s,e.LINK_STATUS))return console.warn(`[PrismBeam]`,e.getProgramInfoLog(s)),null;e.useProgram(s);let G=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,G),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW);let S=e.getAttribLocation(s,`aPos`);e.enableVertexAttribArray(S),e.vertexAttribPointer(S,2,e.FLOAT,!1,0,0);let t=r=>e.getUniformLocation(s,r),o={res:t(`uRes`),time:t(`uTime`),beamX:t(`uBeamX`),edgeY:t(`uEdgeY`),cardL:t(`uCardL`),cardR:t(`uCardR`),cardB:t(`uCardB`),corner:t(`uCorner`),intensity:t(`uIntensity`),spread:t(`uSpread`),edgeLight:t(`uEdgeLight`),asym:t(`uAsym`),beamLen:t(`uBeamLen`),intro:t(`uIntro`),dispersion:t(`uDispersion`),smoke:t(`uSmoke`),speed:t(`uSpeed`),flow:t(`uFlow`),flowSpeed:t(`uFlowSpeed`),pulse:t(`uPulse`),pulseRate:t(`uPulseRate`),balance:t(`uBalance`),spill:t(`uSpill`),reach:t(`uReach`),core:t(`uCoreCol`),glow:t(`uGlowCol`),deep:t(`uDeepCol`),warm:t(`uWarmCol`),mid:t(`uMidCol`),bg:t(`uBgCol`)},k=getComputedStyle(n),m=r=>O(k.getPropertyValue(r)||``);e.uniform1f(o.beamX,l.beamX),e.uniform1f(o.intensity,l.intensity),e.uniform1f(o.spread,l.spread),e.uniform1f(o.edgeLight,l.edgeLight),e.uniform1f(o.asym,l.asym),e.uniform1f(o.beamLen,l.beamLength/100),e.uniform1f(o.dispersion,l.dispersion),e.uniform1f(o.smoke,l.smoke),e.uniform1f(o.speed,l.speed),e.uniform1f(o.flow,l.flow),e.uniform1f(o.flowSpeed,l.flowSpeed),e.uniform1f(o.pulse,l.pulse),e.uniform1f(o.pulseRate,l.pulseRate),e.uniform1f(o.balance,l.balance),e.uniform1f(o.spill,l.spill),e.uniform1f(o.reach,l.reach),e.uniform3fv(o.core,m(p.core)),e.uniform3fv(o.glow,m(p.glow)),e.uniform3fv(o.deep,m(p.deep)),e.uniform3fv(o.warm,m(p.warm)),e.uniform3fv(o.mid,m(p.mid)),e.uniform3f(o.bg,0,0,0);let u=0,d=!1,P=!1,x=!0,b=!1,w=0,R=!0,M=()=>{R=!1;let r=Math.max(n.clientWidth,1),c=Math.max(n.clientHeight,1),h=Math.min(window.devicePixelRatio||1,X),v=Math.max(1,Math.round(r*h)),g=Math.max(1,Math.round(c*h));(a.width!==v||a.height!==g)&&(a.width=v,a.height=g);let _=Math.min(f.offsetWidth,r),I=(r-_)/2,T=f.offsetTop-n.offsetTop;e.viewport(0,0,v,g),e.uniform2f(o.res,v,g),e.uniform1f(o.edgeY,T/c),e.uniform1f(o.cardL,I/r),e.uniform1f(o.cardR,(I+_)/r),e.uniform1f(o.cardB,(T+f.offsetHeight)/c),e.uniform1f(o.corner,l.radius/r)},q=r=>{if(u=0,d||b||!x||document.hidden)return;P||(P=!0,w=r),R&&M();let c=l.introDuration*1e3,h=Math.min(Math.max(r-w-i,0)/c,1);e.uniform1f(o.time,(r-w)/1e3),e.uniform1f(o.intro,h),e.drawArrays(e.TRIANGLES,0,3),u=requestAnimationFrame(q)},y=()=>{!u&&!d&&!b&&x&&!document.hidden&&(u=requestAnimationFrame(q))},C=new ResizeObserver(()=>{R=!0});C.observe(n),C.observe(f);let A=new IntersectionObserver(([r])=>{x=r.isIntersecting,y()});A.observe(n);let E=()=>y(),F=r=>{r.preventDefault(),b=!0,cancelAnimationFrame(u),u=0};return document.addEventListener(`visibilitychange`,E),a.addEventListener(`webglcontextlost`,F),y(),{destroy(){d||(d=!0,cancelAnimationFrame(u),C.disconnect(),A.disconnect(),document.removeEventListener(`visibilitychange`,E),a.removeEventListener(`webglcontextlost`,F),e.deleteBuffer(G),e.deleteProgram(s),e.deleteShader(L),e.deleteShader(B),e.getExtension(`WEBGL_lose_context`)?.loseContext())}}}export{W as startBeam};