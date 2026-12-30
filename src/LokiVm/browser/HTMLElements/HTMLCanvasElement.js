/**
 *  HTMLElements/HTMLCanvasElement.js
 */

var HTMLCanvasElement = function HTMLCanvasElement(){
    throw new TypeError("Illegal constructor");
};lokiVm.safefunction(HTMLCanvasElement);
Object.defineProperties(HTMLCanvasElement.prototype,{
    [Symbol.toStringTag]: {
        value: "HTMLCanvasElement",
        configurable:true
    }
})

HTMLCanvasElement.prototype.__proto__ = HTMLElement.prototype;


var WebGLDebugRendererInfo = function WebGLDebugRendererInfo(){
    throw new TypeError("Illegal constructor");
};lokiVm.safefunction(WebGLDebugRendererInfo);
Object.defineProperties(WebGLDebugRendererInfo.prototype,{
    [Symbol.toStringTag]: {
        value: "WebGLDebugRendererInfo",
        configurable:true
    }
})

WebGLDebugRendererInfo.prototype.UNMASKED_RENDERER_WEBGL = 37446
WebGLDebugRendererInfo.prototype.UNMASKED_VENDOR_WEBGL = 37445


var wdri = {};
wdri.__proto__ = WebGLDebugRendererInfo.prototype;
wdri = lokiVm.proxy(wdri);



var WebGLRenderingContext = function WebGLRenderingContext(){
    throw new TypeError("Illegal constructor");
};lokiVm.safefunction(WebGLRenderingContext);
Object.defineProperties(WebGLRenderingContext.prototype,{
    [Symbol.toStringTag]: {
        value: "WebGLRenderingContext",
        configurable:true
    }
})

/**
 * ⚠️ 下面这几项原本是【硬编码】的机器指纹(某台 Mac 的 Intel 显卡、某张固定的 canvas 图),
 *    换任何机器都会带着别人的显卡和画布出门 —— 和硬编码 cookie/URL 同一类问题。
 *    现已改为数据驱动:
 *      lokiVm.memory.webglData   ← profiles/<name>/webgl.json (浏览器事实)
 *      lokiVm.memory.canvasData  ← targets/<t>/derived/<profile>.json (站点×浏览器 交叉产物)
 *      lokiVm.memory.webglParams ← 同上, 站点实际查询过的 getParameter 值
 *    没喂数据时退回原来的硬编码值, 老用法不受影响。
 */
WebGLRenderingContext.prototype.getExtension = function getExtension(arg){
    var name = String(arg);
    if(name === "WEBGL_debug_renderer_info"){ return wdri; }
    var gl = lokiVm.memory.webglData;
    if (gl && gl.extensions) {
        // 真实浏览器: 支持就返回一个对象, 不支持返回 null。
        // 这一位会进指纹位图, null 与 {} 的区别直接决定该位是 0 还是 1。
        return gl.extensions.indexOf(name) >= 0 ? {} : null;
    }
    return null;
};lokiVm.safefunction(WebGLRenderingContext.prototype.getExtension);

WebGLRenderingContext.prototype.getSupportedExtensions = function getSupportedExtensions(){
    var gl = lokiVm.memory.webglData;
    return (gl && gl.extensions) ? gl.extensions.slice() : [];
};lokiVm.safefunction(WebGLRenderingContext.prototype.getSupportedExtensions);
WebGLRenderingContext.prototype.getParameter = function getParameter(pname){
    var rec = lokiVm.memory.webglParams;                 // 站点实际查询过的原始值(最准)
    if (rec && rec[pname] !== undefined) return rec[pname];
    var gl = lokiVm.memory.webglData;                    // profile 抓的浏览器事实
    if (gl) {
        if (pname == 37445) return gl.unmaskedVendor   != null ? gl.unmaskedVendor   : gl.vendor;
        if (pname == 37446) return gl.unmaskedRenderer != null ? gl.unmaskedRenderer : gl.renderer;
        if (pname == 7936)  return gl.vendor;
        if (pname == 7937)  return gl.renderer;
        if (pname == 7938)  return gl.version;
        if (pname == 35724) return gl.shadingLanguageVersion;
    }
    if(pname == 37445){ return 'WebKit' }
    if(pname == 37446){ return 'WebKit WebGL' }
    return 0;
};lokiVm.safefunction(WebGLRenderingContext.prototype.getParameter);
WebGLRenderingContext.prototype.createBuffer = function createBuffer(arg){
    return {}
};lokiVm.safefunction(WebGLRenderingContext.prototype.createBuffer);
WebGLRenderingContext.prototype.bindBuffer = function bindBuffer(target, buffer){
};lokiVm.safefunction(WebGLRenderingContext.prototype.bindBuffer);
WebGLRenderingContext.prototype.bufferData = function bufferData(target, buffer){
};lokiVm.safefunction(WebGLRenderingContext.prototype.bufferData);
WebGLRenderingContext.prototype.createProgram = function createProgram(){
    return {}
};lokiVm.safefunction(WebGLRenderingContext.prototype.createProgram);
WebGLRenderingContext.prototype.createShader = function createShader(type){
    return {}
};lokiVm.safefunction(WebGLRenderingContext.prototype.createShader);
WebGLRenderingContext.prototype.shaderSource = function shaderSource(shader, source){
};lokiVm.safefunction(WebGLRenderingContext.prototype.shaderSource);


WebGLRenderingContext.prototype.drawingBufferWidth=300;

WebGLRenderingContext.prototype.drawingBufferHeight=150;

WebGLRenderingContext.prototype.DEPTH_BUFFER_BIT=256;

WebGLRenderingContext.prototype.STENCIL_BUFFER_BIT=1024;

WebGLRenderingContext.prototype.COLOR_BUFFER_BIT=16384;

WebGLRenderingContext.prototype.POINTS=0;

WebGLRenderingContext.prototype.LINES=1;

WebGLRenderingContext.prototype.LINE_LOOP=2;

WebGLRenderingContext.prototype.LINE_STRIP=3;

WebGLRenderingContext.prototype.TRIANGLES=4;

WebGLRenderingContext.prototype.TRIANGLE_STRIP=5;

WebGLRenderingContext.prototype.TRIANGLE_FAN=6;

WebGLRenderingContext.prototype.ZERO=0;

WebGLRenderingContext.prototype.ONE=1;

WebGLRenderingContext.prototype.SRC_COLOR=768;

WebGLRenderingContext.prototype.ONE_MINUS_SRC_COLOR=769;

WebGLRenderingContext.prototype.SRC_ALPHA=770;

WebGLRenderingContext.prototype.ONE_MINUS_SRC_ALPHA=771;

WebGLRenderingContext.prototype.DST_ALPHA=772;

WebGLRenderingContext.prototype.ONE_MINUS_DST_ALPHA=773;

WebGLRenderingContext.prototype.DST_COLOR=774;

WebGLRenderingContext.prototype.ONE_MINUS_DST_COLOR=775;

WebGLRenderingContext.prototype.SRC_ALPHA_SATURATE=776;

WebGLRenderingContext.prototype.FUNC_ADD=32774;

WebGLRenderingContext.prototype.BLEND_EQUATION=32777;

WebGLRenderingContext.prototype.BLEND_EQUATION_RGB=32777;

WebGLRenderingContext.prototype.BLEND_EQUATION_ALPHA=34877;

WebGLRenderingContext.prototype.FUNC_SUBTRACT=32778;

WebGLRenderingContext.prototype.FUNC_REVERSE_SUBTRACT=32779;

WebGLRenderingContext.prototype.BLEND_DST_RGB=32968;

WebGLRenderingContext.prototype.BLEND_SRC_RGB=32969;

WebGLRenderingContext.prototype.BLEND_DST_ALPHA=32970;

WebGLRenderingContext.prototype.BLEND_SRC_ALPHA=32971;

WebGLRenderingContext.prototype.CONSTANT_COLOR=32769;

WebGLRenderingContext.prototype.ONE_MINUS_CONSTANT_COLOR=32770;

WebGLRenderingContext.prototype.CONSTANT_ALPHA=32771;

WebGLRenderingContext.prototype.ONE_MINUS_CONSTANT_ALPHA=32772;

WebGLRenderingContext.prototype.BLEND_COLOR=32773;

WebGLRenderingContext.prototype.ARRAY_BUFFER=34962;

WebGLRenderingContext.prototype.ELEMENT_ARRAY_BUFFER=34963;

WebGLRenderingContext.prototype.ARRAY_BUFFER_BINDING=34964;

WebGLRenderingContext.prototype.ELEMENT_ARRAY_BUFFER_BINDING=34965;

WebGLRenderingContext.prototype.STREAM_DRAW=35040;

WebGLRenderingContext.prototype.STATIC_DRAW=35044;

WebGLRenderingContext.prototype.DYNAMIC_DRAW=35048;

WebGLRenderingContext.prototype.BUFFER_SIZE=34660;

WebGLRenderingContext.prototype.BUFFER_USAGE=34661;

WebGLRenderingContext.prototype.CURRENT_VERTEX_ATTRIB=34342;

WebGLRenderingContext.prototype.FRONT=1028;

WebGLRenderingContext.prototype.BACK=1029;

WebGLRenderingContext.prototype.FRONT_AND_BACK=1032;

WebGLRenderingContext.prototype.TEXTURE_2D=3553;

WebGLRenderingContext.prototype.CULL_FACE=2884;

WebGLRenderingContext.prototype.BLEND=3042;

WebGLRenderingContext.prototype.DITHER=3024;

WebGLRenderingContext.prototype.STENCIL_TEST=2960;

WebGLRenderingContext.prototype.DEPTH_TEST=2929;

WebGLRenderingContext.prototype.SCISSOR_TEST=3089;

WebGLRenderingContext.prototype.POLYGON_OFFSET_FILL=32823;

WebGLRenderingContext.prototype.SAMPLE_ALPHA_TO_COVERAGE=32926;

WebGLRenderingContext.prototype.SAMPLE_COVERAGE=32928;

WebGLRenderingContext.prototype.NO_ERROR=0;

WebGLRenderingContext.prototype.INVALID_ENUM=1280;

WebGLRenderingContext.prototype.INVALID_VALUE=1281;

WebGLRenderingContext.prototype.INVALID_OPERATION=1282;

WebGLRenderingContext.prototype.OUT_OF_MEMORY=1285;

WebGLRenderingContext.prototype.CW=2304;

WebGLRenderingContext.prototype.CCW=2305;

WebGLRenderingContext.prototype.LINE_WIDTH=2849;

WebGLRenderingContext.prototype.ALIASED_POINT_SIZE_RANGE=33901;

WebGLRenderingContext.prototype.ALIASED_LINE_WIDTH_RANGE=33902;

WebGLRenderingContext.prototype.CULL_FACE_MODE=2885;

WebGLRenderingContext.prototype.FRONT_FACE=2886;

WebGLRenderingContext.prototype.DEPTH_RANGE=2928;

WebGLRenderingContext.prototype.DEPTH_WRITEMASK=2930;

WebGLRenderingContext.prototype.DEPTH_CLEAR_VALUE=2931;

WebGLRenderingContext.prototype.DEPTH_FUNC=2932;

WebGLRenderingContext.prototype.STENCIL_CLEAR_VALUE=2961;

WebGLRenderingContext.prototype.STENCIL_FUNC=2962;

WebGLRenderingContext.prototype.STENCIL_FAIL=2964;

WebGLRenderingContext.prototype.STENCIL_PASS_DEPTH_FAIL=2965;

WebGLRenderingContext.prototype.STENCIL_PASS_DEPTH_PASS=2966;

WebGLRenderingContext.prototype.STENCIL_REF=2967;

WebGLRenderingContext.prototype.STENCIL_VALUE_MASK=2963;

WebGLRenderingContext.prototype.STENCIL_WRITEMASK=2968;

WebGLRenderingContext.prototype.STENCIL_BACK_FUNC=34816;

WebGLRenderingContext.prototype.STENCIL_BACK_FAIL=34817;

WebGLRenderingContext.prototype.STENCIL_BACK_PASS_DEPTH_FAIL=34818;

WebGLRenderingContext.prototype.STENCIL_BACK_PASS_DEPTH_PASS=34819;

WebGLRenderingContext.prototype.STENCIL_BACK_REF=36003;

WebGLRenderingContext.prototype.STENCIL_BACK_VALUE_MASK=36004;

WebGLRenderingContext.prototype.STENCIL_BACK_WRITEMASK=36005;

WebGLRenderingContext.prototype.VIEWPORT=2978;

WebGLRenderingContext.prototype.SCISSOR_BOX=3088;

WebGLRenderingContext.prototype.COLOR_CLEAR_VALUE=3106;

WebGLRenderingContext.prototype.COLOR_WRITEMASK=3107;

WebGLRenderingContext.prototype.UNPACK_ALIGNMENT=3317;

WebGLRenderingContext.prototype.PACK_ALIGNMENT=3333;

WebGLRenderingContext.prototype.MAX_TEXTURE_SIZE=3379;

WebGLRenderingContext.prototype.MAX_VIEWPORT_DIMS=3386;

WebGLRenderingContext.prototype.SUBPIXEL_BITS=3408;

WebGLRenderingContext.prototype.RED_BITS=3410;

WebGLRenderingContext.prototype.GREEN_BITS=3411;

WebGLRenderingContext.prototype.BLUE_BITS=3412;

WebGLRenderingContext.prototype.ALPHA_BITS=3413;

WebGLRenderingContext.prototype.DEPTH_BITS=3414;

WebGLRenderingContext.prototype.STENCIL_BITS=3415;

WebGLRenderingContext.prototype.POLYGON_OFFSET_UNITS=10752;

WebGLRenderingContext.prototype.POLYGON_OFFSET_FACTOR=32824;

WebGLRenderingContext.prototype.TEXTURE_BINDING_2D=32873;

WebGLRenderingContext.prototype.SAMPLE_BUFFERS=32936;

WebGLRenderingContext.prototype.SAMPLES=32937;

WebGLRenderingContext.prototype.SAMPLE_COVERAGE_VALUE=32938;

WebGLRenderingContext.prototype.SAMPLE_COVERAGE_INVERT=32939;

WebGLRenderingContext.prototype.COMPRESSED_TEXTURE_FORMATS=34467;

WebGLRenderingContext.prototype.DONT_CARE=4352;

WebGLRenderingContext.prototype.FASTEST=4353;

WebGLRenderingContext.prototype.NICEST=4354;

WebGLRenderingContext.prototype.GENERATE_MIPMAP_HINT=33170;

WebGLRenderingContext.prototype.BYTE=5120;

WebGLRenderingContext.prototype.UNSIGNED_BYTE=5121;

WebGLRenderingContext.prototype.SHORT=5122;

WebGLRenderingContext.prototype.UNSIGNED_SHORT=5123;

WebGLRenderingContext.prototype.INT=5124;

WebGLRenderingContext.prototype.UNSIGNED_INT=5125;

WebGLRenderingContext.prototype.FLOAT=5126;

WebGLRenderingContext.prototype.DEPTH_COMPONENT=6402;

WebGLRenderingContext.prototype.ALPHA=6406;

WebGLRenderingContext.prototype.RGB=6407;

WebGLRenderingContext.prototype.RGBA=6408;

WebGLRenderingContext.prototype.LUMINANCE=6409;

WebGLRenderingContext.prototype.LUMINANCE_ALPHA=6410;

WebGLRenderingContext.prototype.UNSIGNED_SHORT_4_4_4_4=32819;

WebGLRenderingContext.prototype.UNSIGNED_SHORT_5_5_5_1=32820;

WebGLRenderingContext.prototype.UNSIGNED_SHORT_5_6_5=33635;

WebGLRenderingContext.prototype.FRAGMENT_SHADER=35632;

WebGLRenderingContext.prototype.VERTEX_SHADER=35633;

WebGLRenderingContext.prototype.MAX_VERTEX_ATTRIBS=34921;

WebGLRenderingContext.prototype.MAX_VERTEX_UNIFORM_VECTORS=36347;

WebGLRenderingContext.prototype.MAX_VARYING_VECTORS=36348;

WebGLRenderingContext.prototype.MAX_COMBINED_TEXTURE_IMAGE_UNITS=35661;

WebGLRenderingContext.prototype.MAX_VERTEX_TEXTURE_IMAGE_UNITS=35660;

WebGLRenderingContext.prototype.MAX_TEXTURE_IMAGE_UNITS=34930;

WebGLRenderingContext.prototype.MAX_FRAGMENT_UNIFORM_VECTORS=36349;

WebGLRenderingContext.prototype.SHADER_TYPE=35663;

WebGLRenderingContext.prototype.DELETE_STATUS=35712;

WebGLRenderingContext.prototype.LINK_STATUS=35714;

WebGLRenderingContext.prototype.VALIDATE_STATUS=35715;

WebGLRenderingContext.prototype.ATTACHED_SHADERS=35717;

WebGLRenderingContext.prototype.ACTIVE_UNIFORMS=35718;

WebGLRenderingContext.prototype.ACTIVE_ATTRIBUTES=35721;

WebGLRenderingContext.prototype.SHADING_LANGUAGE_VERSION=35724;

WebGLRenderingContext.prototype.CURRENT_PROGRAM=35725;

WebGLRenderingContext.prototype.NEVER=512;

WebGLRenderingContext.prototype.LESS=513;

WebGLRenderingContext.prototype.EQUAL=514;

WebGLRenderingContext.prototype.LEQUAL=515;

WebGLRenderingContext.prototype.GREATER=516;

WebGLRenderingContext.prototype.NOTEQUAL=517;

WebGLRenderingContext.prototype.GEQUAL=518;

WebGLRenderingContext.prototype.ALWAYS=519;

WebGLRenderingContext.prototype.KEEP=7680;

WebGLRenderingContext.prototype.REPLACE=7681;

WebGLRenderingContext.prototype.INCR=7682;

WebGLRenderingContext.prototype.DECR=7683;

WebGLRenderingContext.prototype.INVERT=5386;

WebGLRenderingContext.prototype.INCR_WRAP=34055;

WebGLRenderingContext.prototype.DECR_WRAP=34056;

WebGLRenderingContext.prototype.VENDOR=7936;

WebGLRenderingContext.prototype.RENDERER=7937;

WebGLRenderingContext.prototype.VERSION=7938;

WebGLRenderingContext.prototype.NEAREST=9728;

WebGLRenderingContext.prototype.LINEAR=9729;

WebGLRenderingContext.prototype.NEAREST_MIPMAP_NEAREST=9984;

WebGLRenderingContext.prototype.LINEAR_MIPMAP_NEAREST=9985;

WebGLRenderingContext.prototype.NEAREST_MIPMAP_LINEAR=9986;

WebGLRenderingContext.prototype.LINEAR_MIPMAP_LINEAR=9987;

WebGLRenderingContext.prototype.TEXTURE_MAG_FILTER=10240;

WebGLRenderingContext.prototype.TEXTURE_MIN_FILTER=10241;

WebGLRenderingContext.prototype.TEXTURE_WRAP_S=10242;

WebGLRenderingContext.prototype.TEXTURE_WRAP_T=10243;

WebGLRenderingContext.prototype.TEXTURE=5890;

WebGLRenderingContext.prototype.TEXTURE_CUBE_MAP=34067;

WebGLRenderingContext.prototype.TEXTURE_BINDING_CUBE_MAP=34068;

WebGLRenderingContext.prototype.TEXTURE_CUBE_MAP_POSITIVE_X=34069;

WebGLRenderingContext.prototype.TEXTURE_CUBE_MAP_NEGATIVE_X=34070;

WebGLRenderingContext.prototype.TEXTURE_CUBE_MAP_POSITIVE_Y=34071;

WebGLRenderingContext.prototype.TEXTURE_CUBE_MAP_NEGATIVE_Y=34072;

WebGLRenderingContext.prototype.TEXTURE_CUBE_MAP_POSITIVE_Z=34073;

WebGLRenderingContext.prototype.TEXTURE_CUBE_MAP_NEGATIVE_Z=34074;

WebGLRenderingContext.prototype.MAX_CUBE_MAP_TEXTURE_SIZE=34076;

WebGLRenderingContext.prototype.TEXTURE0=33984;

WebGLRenderingContext.prototype.TEXTURE1=33985;

WebGLRenderingContext.prototype.TEXTURE2=33986;

WebGLRenderingContext.prototype.TEXTURE3=33987;

WebGLRenderingContext.prototype.TEXTURE4=33988;

WebGLRenderingContext.prototype.TEXTURE5=33989;

WebGLRenderingContext.prototype.TEXTURE6=33990;

WebGLRenderingContext.prototype.TEXTURE7=33991;

WebGLRenderingContext.prototype.TEXTURE8=33992;

WebGLRenderingContext.prototype.TEXTURE9=33993;

WebGLRenderingContext.prototype.TEXTURE10=33994;

WebGLRenderingContext.prototype.TEXTURE11=33995;

WebGLRenderingContext.prototype.TEXTURE12=33996;

WebGLRenderingContext.prototype.TEXTURE13=33997;

WebGLRenderingContext.prototype.TEXTURE14=33998;

WebGLRenderingContext.prototype.TEXTURE15=33999;

WebGLRenderingContext.prototype.TEXTURE16=34000;

WebGLRenderingContext.prototype.TEXTURE17=34001;

WebGLRenderingContext.prototype.TEXTURE18=34002;

WebGLRenderingContext.prototype.TEXTURE19=34003;

WebGLRenderingContext.prototype.TEXTURE20=34004;

WebGLRenderingContext.prototype.TEXTURE21=34005;

WebGLRenderingContext.prototype.TEXTURE22=34006;

WebGLRenderingContext.prototype.TEXTURE23=34007;

WebGLRenderingContext.prototype.TEXTURE24=34008;

WebGLRenderingContext.prototype.TEXTURE25=34009;

WebGLRenderingContext.prototype.TEXTURE26=34010;

WebGLRenderingContext.prototype.TEXTURE27=34011;

WebGLRenderingContext.prototype.TEXTURE28=34012;

WebGLRenderingContext.prototype.TEXTURE29=34013;

WebGLRenderingContext.prototype.TEXTURE30=34014;

WebGLRenderingContext.prototype.TEXTURE31=34015;

WebGLRenderingContext.prototype.ACTIVE_TEXTURE=34016;

WebGLRenderingContext.prototype.REPEAT=10497;

WebGLRenderingContext.prototype.CLAMP_TO_EDGE=33071;

WebGLRenderingContext.prototype.MIRRORED_REPEAT=33648;

WebGLRenderingContext.prototype.FLOAT_VEC2=35664;

WebGLRenderingContext.prototype.FLOAT_VEC3=35665;

WebGLRenderingContext.prototype.FLOAT_VEC4=35666;

WebGLRenderingContext.prototype.INT_VEC2=35667;

WebGLRenderingContext.prototype.INT_VEC3=35668;

WebGLRenderingContext.prototype.INT_VEC4=35669;

WebGLRenderingContext.prototype.BOOL=35670;

WebGLRenderingContext.prototype.BOOL_VEC2=35671;

WebGLRenderingContext.prototype.BOOL_VEC3=35672;

WebGLRenderingContext.prototype.BOOL_VEC4=35673;

WebGLRenderingContext.prototype.FLOAT_MAT2=35674;

WebGLRenderingContext.prototype.FLOAT_MAT3=35675;

WebGLRenderingContext.prototype.FLOAT_MAT4=35676;

WebGLRenderingContext.prototype.SAMPLER_2D=35678;

WebGLRenderingContext.prototype.SAMPLER_CUBE=35680;

WebGLRenderingContext.prototype.VERTEX_ATTRIB_ARRAY_ENABLED=34338;

WebGLRenderingContext.prototype.VERTEX_ATTRIB_ARRAY_SIZE=34339;

WebGLRenderingContext.prototype.VERTEX_ATTRIB_ARRAY_STRIDE=34340;

WebGLRenderingContext.prototype.VERTEX_ATTRIB_ARRAY_TYPE=34341;

WebGLRenderingContext.prototype.VERTEX_ATTRIB_ARRAY_NORMALIZED=34922;

WebGLRenderingContext.prototype.VERTEX_ATTRIB_ARRAY_POINTER=34373;

WebGLRenderingContext.prototype.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING=34975;

WebGLRenderingContext.prototype.IMPLEMENTATION_COLOR_READ_TYPE=35738;

WebGLRenderingContext.prototype.IMPLEMENTATION_COLOR_READ_FORMAT=35739;

WebGLRenderingContext.prototype.COMPILE_STATUS=35713;

WebGLRenderingContext.prototype.LOW_FLOAT=36336;

WebGLRenderingContext.prototype.MEDIUM_FLOAT=36337;

WebGLRenderingContext.prototype.HIGH_FLOAT=36338;

WebGLRenderingContext.prototype.LOW_INT=36339;

WebGLRenderingContext.prototype.MEDIUM_INT=36340;

WebGLRenderingContext.prototype.HIGH_INT=36341;

WebGLRenderingContext.prototype.FRAMEBUFFER=36160;

WebGLRenderingContext.prototype.RENDERBUFFER=36161;

WebGLRenderingContext.prototype.RGBA4=32854;

WebGLRenderingContext.prototype.RGB5_A1=32855;

WebGLRenderingContext.prototype.RGB565=36194;

WebGLRenderingContext.prototype.DEPTH_COMPONENT16=33189;

WebGLRenderingContext.prototype.STENCIL_INDEX8=36168;

WebGLRenderingContext.prototype.DEPTH_STENCIL=34041;

WebGLRenderingContext.prototype.RENDERBUFFER_WIDTH=36162;

WebGLRenderingContext.prototype.RENDERBUFFER_HEIGHT=36163;

WebGLRenderingContext.prototype.RENDERBUFFER_INTERNAL_FORMAT=36164;

WebGLRenderingContext.prototype.RENDERBUFFER_RED_SIZE=36176;

WebGLRenderingContext.prototype.RENDERBUFFER_GREEN_SIZE=36177;

WebGLRenderingContext.prototype.RENDERBUFFER_BLUE_SIZE=36178;

WebGLRenderingContext.prototype.RENDERBUFFER_ALPHA_SIZE=36179;

WebGLRenderingContext.prototype.RENDERBUFFER_DEPTH_SIZE=36180;

WebGLRenderingContext.prototype.RENDERBUFFER_STENCIL_SIZE=36181;

WebGLRenderingContext.prototype.FRAMEBUFFER_ATTACHMENT_OBJECT_TYPE=36048;

WebGLRenderingContext.prototype.FRAMEBUFFER_ATTACHMENT_OBJECT_NAME=36049;

WebGLRenderingContext.prototype.FRAMEBUFFER_ATTACHMENT_TEXTURE_LEVEL=36050;

WebGLRenderingContext.prototype.FRAMEBUFFER_ATTACHMENT_TEXTURE_CUBE_MAP_FACE=36051;

WebGLRenderingContext.prototype.COLOR_ATTACHMENT0=36064;

WebGLRenderingContext.prototype.DEPTH_ATTACHMENT=36096;

WebGLRenderingContext.prototype.STENCIL_ATTACHMENT=36128;

WebGLRenderingContext.prototype.DEPTH_STENCIL_ATTACHMENT=33306;

WebGLRenderingContext.prototype.NONE=0;

WebGLRenderingContext.prototype.FRAMEBUFFER_COMPLETE=36053;

WebGLRenderingContext.prototype.FRAMEBUFFER_INCOMPLETE_ATTACHMENT=36054;

WebGLRenderingContext.prototype.FRAMEBUFFER_INCOMPLETE_MISSING_ATTACHMENT=36055;

WebGLRenderingContext.prototype.FRAMEBUFFER_INCOMPLETE_DIMENSIONS=36057;

WebGLRenderingContext.prototype.FRAMEBUFFER_UNSUPPORTED=36061;

WebGLRenderingContext.prototype.FRAMEBUFFER_BINDING=36006;

WebGLRenderingContext.prototype.RENDERBUFFER_BINDING=36007;

WebGLRenderingContext.prototype.MAX_RENDERBUFFER_SIZE=34024;

WebGLRenderingContext.prototype.INVALID_FRAMEBUFFER_OPERATION=1286;

WebGLRenderingContext.prototype.UNPACK_FLIP_Y_WEBGL=37440;

WebGLRenderingContext.prototype.UNPACK_PREMULTIPLY_ALPHA_WEBGL=37441;

WebGLRenderingContext.prototype.CONTEXT_LOST_WEBGL=37442;

WebGLRenderingContext.prototype.UNPACK_COLORSPACE_CONVERSION_WEBGL=37443;

WebGLRenderingContext.prototype.BROWSER_DEFAULT_WEBGL=37444;

WebGLRenderingContext.prototype.activeTexture=function activeTexture(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.activeTexture);

WebGLRenderingContext.prototype.attachShader=function attachShader(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.attachShader);

WebGLRenderingContext.prototype.bindAttribLocation=function bindAttribLocation(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.bindAttribLocation);

WebGLRenderingContext.prototype.bindRenderbuffer=function bindRenderbuffer(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.bindRenderbuffer);

WebGLRenderingContext.prototype.blendColor=function blendColor(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.blendColor);

WebGLRenderingContext.prototype.blendEquation=function blendEquation(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.blendEquation);

WebGLRenderingContext.prototype.blendEquationSeparate=function blendEquationSeparate(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.blendEquationSeparate);

WebGLRenderingContext.prototype.blendFunc=function blendFunc(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.blendFunc);

WebGLRenderingContext.prototype.blendFuncSeparate=function blendFuncSeparate(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.blendFuncSeparate);

WebGLRenderingContext.prototype.bufferData=function bufferData(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.bufferData);

WebGLRenderingContext.prototype.bufferSubData=function bufferSubData(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.bufferSubData);

WebGLRenderingContext.prototype.checkFramebufferStatus=function checkFramebufferStatus(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.checkFramebufferStatus);

WebGLRenderingContext.prototype.compileShader=function compileShader(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.compileShader);

WebGLRenderingContext.prototype.compressedTexImage2D=function compressedTexImage2D(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.compressedTexImage2D);

WebGLRenderingContext.prototype.compressedTexSubImage2D=function compressedTexSubImage2D(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.compressedTexSubImage2D);

WebGLRenderingContext.prototype.copyTexImage2D=function copyTexImage2D(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.copyTexImage2D);

WebGLRenderingContext.prototype.copyTexSubImage2D=function copyTexSubImage2D(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.copyTexSubImage2D);


WebGLRenderingContext.prototype.createFramebuffer=function createFramebuffer(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.createFramebuffer);


WebGLRenderingContext.prototype.createRenderbuffer=function createRenderbuffer(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.createRenderbuffer);


WebGLRenderingContext.prototype.createTexture=function createTexture(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.createTexture);

WebGLRenderingContext.prototype.cullFace=function cullFace(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.cullFace);

WebGLRenderingContext.prototype.deleteBuffer=function deleteBuffer(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.deleteBuffer);

WebGLRenderingContext.prototype.deleteFramebuffer=function deleteFramebuffer(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.deleteFramebuffer);

WebGLRenderingContext.prototype.deleteProgram=function deleteProgram(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.deleteProgram);

WebGLRenderingContext.prototype.deleteRenderbuffer=function deleteRenderbuffer(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.deleteRenderbuffer);

WebGLRenderingContext.prototype.deleteShader=function deleteShader(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.deleteShader);

WebGLRenderingContext.prototype.deleteTexture=function deleteTexture(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.deleteTexture);

WebGLRenderingContext.prototype.depthFunc=function depthFunc(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.depthFunc);

WebGLRenderingContext.prototype.depthMask=function depthMask(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.depthMask);

WebGLRenderingContext.prototype.depthRange=function depthRange(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.depthRange);

WebGLRenderingContext.prototype.detachShader=function detachShader(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.detachShader);

WebGLRenderingContext.prototype.disable=function disable(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.disable);

WebGLRenderingContext.prototype.enable=function enable(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.enable);

WebGLRenderingContext.prototype.finish=function finish(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.finish);

WebGLRenderingContext.prototype.flush=function flush(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.flush);

WebGLRenderingContext.prototype.framebufferRenderbuffer=function framebufferRenderbuffer(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.framebufferRenderbuffer);

WebGLRenderingContext.prototype.framebufferTexture2D=function framebufferTexture2D(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.framebufferTexture2D);

WebGLRenderingContext.prototype.frontFace=function frontFace(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.frontFace);

WebGLRenderingContext.prototype.generateMipmap=function generateMipmap(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.generateMipmap);

WebGLRenderingContext.prototype.getActiveAttrib=function getActiveAttrib(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.getActiveAttrib);

WebGLRenderingContext.prototype.getActiveUniform=function getActiveUniform(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.getActiveUniform);

WebGLRenderingContext.prototype.getAttachedShaders=function getAttachedShaders(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.getAttachedShaders);

WebGLRenderingContext.prototype.getAttribLocation=function getAttribLocation(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.getAttribLocation);

WebGLRenderingContext.prototype.getBufferParameter=function getBufferParameter(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.getBufferParameter);

WebGLRenderingContext.prototype.getContextAttributes=function getContextAttributes(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.getContextAttributes);

WebGLRenderingContext.prototype.getError=function getError(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.getError);

// 上方已按数据驱动实现对应 WebGL 方法，避免重复定义覆盖。
//    同一个方法在本文件里定义两次是历史遗留, 后者胜出 —— 已删除后者。
//    (已移除历史空桩)

WebGLRenderingContext.prototype.getFramebufferAttachmentParameter=function getFramebufferAttachmentParameter(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.getFramebufferAttachmentParameter);

// 上方已按数据驱动实现对应 WebGL 方法，避免重复定义覆盖。
//    同一个方法在本文件里定义两次是历史遗留, 后者胜出 —— 已删除后者。
//    (已移除历史空桩)

WebGLRenderingContext.prototype.getProgramInfoLog=function getProgramInfoLog(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.getProgramInfoLog);

WebGLRenderingContext.prototype.getProgramParameter=function getProgramParameter(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.getProgramParameter);

WebGLRenderingContext.prototype.getRenderbufferParameter=function getRenderbufferParameter(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.getRenderbufferParameter);

WebGLRenderingContext.prototype.getShaderInfoLog=function getShaderInfoLog(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.getShaderInfoLog);

WebGLRenderingContext.prototype.getShaderParameter=function getShaderParameter(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.getShaderParameter);

WebGLRenderingContext.prototype.getShaderPrecisionFormat=function getShaderPrecisionFormat(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.getShaderPrecisionFormat);

WebGLRenderingContext.prototype.getShaderSource=function getShaderSource(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.getShaderSource);

// ⚠️ 同上: 这里原本又定义了一遍 getSupportedExtensions(返回空数组), 会覆盖上面数据驱动的实现。已删除。

WebGLRenderingContext.prototype.getTexParameter=function getTexParameter(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.getTexParameter);

WebGLRenderingContext.prototype.getUniform=function getUniform(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.getUniform);

WebGLRenderingContext.prototype.getUniformLocation=function getUniformLocation(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.getUniformLocation);

WebGLRenderingContext.prototype.getVertexAttrib=function getVertexAttrib(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.getVertexAttrib);

WebGLRenderingContext.prototype.getVertexAttribOffset=function getVertexAttribOffset(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.getVertexAttribOffset);

WebGLRenderingContext.prototype.hint=function hint(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.hint);

WebGLRenderingContext.prototype.isBuffer=function isBuffer(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.isBuffer);

WebGLRenderingContext.prototype.isContextLost=function isContextLost(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.isContextLost);

WebGLRenderingContext.prototype.isEnabled=function isEnabled(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.isEnabled);

WebGLRenderingContext.prototype.isFramebuffer=function isFramebuffer(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.isFramebuffer);

WebGLRenderingContext.prototype.isProgram=function isProgram(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.isProgram);

WebGLRenderingContext.prototype.isRenderbuffer=function isRenderbuffer(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.isRenderbuffer);

WebGLRenderingContext.prototype.isShader=function isShader(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.isShader);

WebGLRenderingContext.prototype.isTexture=function isTexture(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.isTexture);

WebGLRenderingContext.prototype.lineWidth=function lineWidth(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.lineWidth);

WebGLRenderingContext.prototype.linkProgram=function linkProgram(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.linkProgram);

WebGLRenderingContext.prototype.pixelStorei=function pixelStorei(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.pixelStorei);

WebGLRenderingContext.prototype.polygonOffset=function polygonOffset(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.polygonOffset);

WebGLRenderingContext.prototype.readPixels=function readPixels(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.readPixels);

WebGLRenderingContext.prototype.renderbufferStorage=function renderbufferStorage(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.renderbufferStorage);

WebGLRenderingContext.prototype.sampleCoverage=function sampleCoverage(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.sampleCoverage);

WebGLRenderingContext.prototype.shaderSource=function shaderSource(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.shaderSource);

WebGLRenderingContext.prototype.stencilFunc=function stencilFunc(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.stencilFunc);

WebGLRenderingContext.prototype.stencilFuncSeparate=function stencilFuncSeparate(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.stencilFuncSeparate);

WebGLRenderingContext.prototype.stencilMask=function stencilMask(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.stencilMask);

WebGLRenderingContext.prototype.stencilMaskSeparate=function stencilMaskSeparate(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.stencilMaskSeparate);

WebGLRenderingContext.prototype.stencilOp=function stencilOp(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.stencilOp);

WebGLRenderingContext.prototype.stencilOpSeparate=function stencilOpSeparate(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.stencilOpSeparate);

WebGLRenderingContext.prototype.texImage2D=function texImage2D(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.texImage2D);

WebGLRenderingContext.prototype.texParameterf=function texParameterf(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.texParameterf);

WebGLRenderingContext.prototype.texParameteri=function texParameteri(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.texParameteri);

WebGLRenderingContext.prototype.texSubImage2D=function texSubImage2D(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.texSubImage2D);

WebGLRenderingContext.prototype.useProgram=function useProgram(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.useProgram);

WebGLRenderingContext.prototype.validateProgram=function validateProgram(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.validateProgram);

WebGLRenderingContext.prototype.bindBuffer=function bindBuffer(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.bindBuffer);

WebGLRenderingContext.prototype.bindFramebuffer=function bindFramebuffer(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.bindFramebuffer);

WebGLRenderingContext.prototype.bindTexture=function bindTexture(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.bindTexture);

WebGLRenderingContext.prototype.clear=function clear(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.clear);

WebGLRenderingContext.prototype.clearColor=function clearColor(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.clearColor);

WebGLRenderingContext.prototype.clearDepth=function clearDepth(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.clearDepth);

WebGLRenderingContext.prototype.clearStencil=function clearStencil(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.clearStencil);

WebGLRenderingContext.prototype.colorMask=function colorMask(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.colorMask);

WebGLRenderingContext.prototype.disableVertexAttribArray=function disableVertexAttribArray(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.disableVertexAttribArray);

WebGLRenderingContext.prototype.drawArrays=function drawArrays(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.drawArrays);

WebGLRenderingContext.prototype.drawElements=function drawElements(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.drawElements);

WebGLRenderingContext.prototype.enableVertexAttribArray=function enableVertexAttribArray(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.enableVertexAttribArray);

WebGLRenderingContext.prototype.scissor=function scissor(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.scissor);

WebGLRenderingContext.prototype.uniform1f=function uniform1f(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.uniform1f);

WebGLRenderingContext.prototype.uniform1fv=function uniform1fv(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.uniform1fv);

WebGLRenderingContext.prototype.uniform1i=function uniform1i(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.uniform1i);

WebGLRenderingContext.prototype.uniform1iv=function uniform1iv(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.uniform1iv);

WebGLRenderingContext.prototype.uniform2f=function uniform2f(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.uniform2f);

WebGLRenderingContext.prototype.uniform2fv=function uniform2fv(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.uniform2fv);

WebGLRenderingContext.prototype.uniform2i=function uniform2i(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.uniform2i);

WebGLRenderingContext.prototype.uniform2iv=function uniform2iv(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.uniform2iv);

WebGLRenderingContext.prototype.uniform3f=function uniform3f(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.uniform3f);

WebGLRenderingContext.prototype.uniform3fv=function uniform3fv(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.uniform3fv);

WebGLRenderingContext.prototype.uniform3i=function uniform3i(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.uniform3i);

WebGLRenderingContext.prototype.uniform3iv=function uniform3iv(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.uniform3iv);

WebGLRenderingContext.prototype.uniform4f=function uniform4f(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.uniform4f);

WebGLRenderingContext.prototype.uniform4fv=function uniform4fv(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.uniform4fv);

WebGLRenderingContext.prototype.uniform4i=function uniform4i(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.uniform4i);

WebGLRenderingContext.prototype.uniform4iv=function uniform4iv(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.uniform4iv);

WebGLRenderingContext.prototype.uniformMatrix2fv=function uniformMatrix2fv(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.uniformMatrix2fv);

WebGLRenderingContext.prototype.uniformMatrix3fv=function uniformMatrix3fv(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.uniformMatrix3fv);

WebGLRenderingContext.prototype.uniformMatrix4fv=function uniformMatrix4fv(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.uniformMatrix4fv);

WebGLRenderingContext.prototype.vertexAttrib1f=function vertexAttrib1f(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.vertexAttrib1f);

WebGLRenderingContext.prototype.vertexAttrib1fv=function vertexAttrib1fv(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.vertexAttrib1fv);

WebGLRenderingContext.prototype.vertexAttrib2f=function vertexAttrib2f(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.vertexAttrib2f);

WebGLRenderingContext.prototype.vertexAttrib2fv=function vertexAttrib2fv(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.vertexAttrib2fv);

WebGLRenderingContext.prototype.vertexAttrib3f=function vertexAttrib3f(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.vertexAttrib3f);

WebGLRenderingContext.prototype.vertexAttrib3fv=function vertexAttrib3fv(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.vertexAttrib3fv);

WebGLRenderingContext.prototype.vertexAttrib4f=function vertexAttrib4f(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.vertexAttrib4f);

WebGLRenderingContext.prototype.vertexAttrib4fv=function vertexAttrib4fv(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.vertexAttrib4fv);

WebGLRenderingContext.prototype.vertexAttribPointer=function vertexAttribPointer(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.vertexAttribPointer);

WebGLRenderingContext.prototype.viewport=function viewport(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.viewport);

WebGLRenderingContext.prototype.makeXRCompatible=function makeXRCompatible(){};  lokiVm.safefunction(WebGLRenderingContext.prototype.makeXRCompatible);



    var canvas = new(function(){});
    // HTML 规范默认值。之前 canvas 元素连 width/height 都没有 —— 指纹脚本
    // 画之前要定尺寸(canvas.width=300 或 setAttribute), 读到 undefined 就整段崩。
    canvas.width = 300;
    canvas.height = 150;
    canvas.tagName = "CANVAS";
    canvas.nodeName = "CANVAS";
    canvas.localName = "canvas";
    canvas.nodeType = 1;

    canvas.getContext = function(arg){
            if(arg == "2d"){
                return ctx;
            }else if(arg == "webgl"){
                return wrc;
            }
        }
    canvas.toDataURL =  function toDataURL(){
        // 按画布尺寸查表: 当页面绘制多张不同尺寸画布时，优先按 width x height 匹配
        //   所有尺寸都返回同一张, 就等于其中一张必然是错的。
        //   数据来自 targets/<target>/derived/<profile>.json
        var __c = lokiVm.memory.canvasData;
        if (__c && __c.bySize) {
            var __k = (this && this.width) + 'x' + (this && this.height);
            if (__c.bySize[__k]) return __c.bySize[__k];
        }
        // 数据驱动: 优先用 targets/<t>/derived/<profile>.json 里录到的真实渲染结果。
        // canvas 指纹是【站点 × 浏览器】的交叉产物, 写死等于带着别人的画布出门。
        var c = lokiVm.memory.canvasData;
        if (c && c.toDataURL) return c.toDataURL;
        return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    }
    WebGLRenderingContext.prototype.canvas = canvas;


var wrc = {};
wrc.__proto__ = WebGLRenderingContext.prototype;
wrc = lokiVm.proxy(wrc)



var CanvasRenderingContext2D = function CanvasRenderingContext2D(){
    throw new TypeError("Illegal constructor");
};lokiVm.safefunction(CanvasRenderingContext2D);
Object.defineProperties(CanvasRenderingContext2D.prototype,{
    [Symbol.toStringTag]: {
        value: "CanvasRenderingContext2D",
        configurable:true
    }
})

CanvasRenderingContext2D.prototype.fillRect = function(x, y, width, height){
};lokiVm.safefunction(CanvasRenderingContext2D.prototype.fillRect);
CanvasRenderingContext2D.prototype.fillText = function(text, x, y, option){
};lokiVm.safefunction(CanvasRenderingContext2D.prototype.fillText);
CanvasRenderingContext2D.prototype.getExtension = function getExtension(text, x, y, option){
};lokiVm.safefunction(CanvasRenderingContext2D.prototype.getExtension);

CanvasRenderingContext2D.prototype.rect = function rect(x, y, width, height){
};lokiVm.safefunction(CanvasRenderingContext2D.prototype.rect);
CanvasRenderingContext2D.prototype.isPointInPath = function isPointInPath(x, y, width, height){
};lokiVm.safefunction(CanvasRenderingContext2D.prototype.isPointInPath);
CanvasRenderingContext2D.prototype.beginPath = function beginPath(){
};lokiVm.safefunction(CanvasRenderingContext2D.prototype.beginPath);
CanvasRenderingContext2D.prototype.arc = function arc(x, y, radius, startAngle, endAngle, anticlockwise){
};lokiVm.safefunction(CanvasRenderingContext2D.prototype.arc);
CanvasRenderingContext2D.prototype.closePath = function closePath(){
};lokiVm.safefunction(CanvasRenderingContext2D.prototype.closePath);
CanvasRenderingContext2D.prototype.fill = function fill(){
};lokiVm.safefunction(CanvasRenderingContext2D.prototype.fill);


var ctx = {};
ctx.__proto__ = CanvasRenderingContext2D.prototype;

ctx = lokiVm.proxy(ctx);


// 还有除了div以外的其他标签，都统一放到memory中，到时候document创建的时候，直接去memory中找，
/**
 * ★ 接口面必须挂在 **prototype** 上, 不能只挂在实例上。
 *   真实浏览器里 canvas 元素的自有属性是 0 个, getContext/toDataURL/toBlob
 *   全在 HTMLCanvasElement.prototype 上; 只挂实例的话
 *   `HTMLCanvasElement.prototype.toDataURL` 是 undefined ——
 *   脚本常读取 HTMLCanvasElement.prototype.toDataURL 检查原型链与原生函数形态。
 *   实例上那份实现保留不动(会遮蔽原型), 行为不变, 只补上被检查的这一面。
 */
HTMLCanvasElement.prototype.getContext = function getContext(type){
    var el = lokiVm.memory.htmlelements['canvas']();
    return el.getContext(type);
};lokiVm.safefunction(HTMLCanvasElement.prototype.getContext);

HTMLCanvasElement.prototype.toDataURL = function toDataURL(){
    var c = lokiVm.memory.canvasData;
    if (c && c.bySize) {
        var k = (this && this.width) + 'x' + (this && this.height);
        if (c.bySize[k]) return c.bySize[k];
    }
    if (c && c.toDataURL) return c.toDataURL;
    return lokiVm.memory.htmlelements['canvas']().toDataURL();
};lokiVm.safefunction(HTMLCanvasElement.prototype.toDataURL);

// toBlob 只补接口面: 我们没有真实像素也没有 Blob 实现, 回调传 null。
// 指纹脚本几乎都走 toDataURL 取结果, toBlob 主要是被 toString 检查是否原生。
HTMLCanvasElement.prototype.toBlob = function toBlob(callback){
    if (typeof callback !== 'function') {
        throw new TypeError("Failed to execute 'toBlob' on 'HTMLCanvasElement': parameter 1 is not of type 'Function'.");
    }
    setTimeout(function(){ callback(null); }, 0);
};lokiVm.safefunction(HTMLCanvasElement.prototype.toBlob);

lokiVm.memory.htmlelements['canvas'] = function(){
    var canvas = new(function(){});
    // HTML 规范默认值。之前 canvas 元素连 width/height 都没有 —— 指纹脚本
    // 画之前要定尺寸(canvas.width=300 或 setAttribute), 读到 undefined 就整段崩。
    canvas.width = 300;
    canvas.height = 150;
    canvas.tagName = "CANVAS";
    canvas.nodeName = "CANVAS";
    canvas.localName = "canvas";
    canvas.nodeType = 1;

    canvas.getContext = function(arg){
            if(arg == "2d"){
                return ctx;
            }else if(arg == "webgl"){
                return wrc;
            }
        }
    canvas.toDataURL =  function toDataURL(){
        // 按画布尺寸查表: 当页面绘制多张不同尺寸画布时，优先按 width x height 匹配
        //   所有尺寸都返回同一张, 就等于其中一张必然是错的。
        //   数据来自 targets/<target>/derived/<profile>.json
        var __c = lokiVm.memory.canvasData;
        if (__c && __c.bySize) {
            var __k = (this && this.width) + 'x' + (this && this.height);
            if (__c.bySize[__k]) return __c.bySize[__k];
        }
        // 数据驱动: 优先用 targets/<t>/derived/<profile>.json 里录到的真实渲染结果。
        // canvas 指纹是【站点 × 浏览器】的交叉产物, 写死等于带着别人的画布出门。
        var c = lokiVm.memory.canvasData;
        if (c && c.toDataURL) return c.toDataURL;
        return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    }
    

    canvas.__proto__ = HTMLCanvasElement.prototype;
    return lokiVm.proxy(canvas)
};

// ---------------------------------------------------------------- transferControlToOffscreen
//
// ★ 这是通往 OffscreenCanvas/Worker 那条路的**入口**。
//   实测: 浏览器里 `document.createElement('canvas').transferControlToOffscreen` 是 function,
//   若仿真环境缺少该方法，依赖 OffscreenCanvas + Worker 的分支将无法进入
//   (loki 侧 new Worker / new Blob / URL.createObjectURL 计数全为 0,
//    而浏览器同一份物料会起约 96 个 blob Worker)。
//
//   放在这里而不是 Worker.js: Worker.js 的加载顺序在 HTMLElements 之前,
//   那时 HTMLCanvasElement 还没定义; OffscreenCanvas 则已经有了。
if (typeof OffscreenCanvas !== 'undefined') {
    HTMLCanvasElement.prototype.transferControlToOffscreen = function transferControlToOffscreen() {
        var w = 300, h = 150;
        try { if (this && this.width) w = this.width; } catch (e) { }
        try { if (this && this.height) h = this.height; } catch (e) { }
        return new OffscreenCanvas(w, h);
    };lokiVm.safefunction(HTMLCanvasElement.prototype.transferControlToOffscreen);
}

