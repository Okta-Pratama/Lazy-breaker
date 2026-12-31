// @generated oleh `pnpm coach:bundle` dari packages/core/src/coach. Jangan diedit.
// source-hash: bafdaf879cbfad6c
// ../../node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/core/util.js
function getEnumValues(entries) {
	const numericValues = Object.values(entries).filter((v) => typeof v === "number");
	return Object.entries(entries).filter(([k, _]) => numericValues.indexOf(+k) === -1).map(([_, v]) => v);
}
function joinValues(array, separator = "|") {
	return array.map((val) => stringifyPrimitive(val)).join(separator);
}
function jsonStringifyReplacer(_, value) {
	if (typeof value === "bigint") return value.toString();
	return value;
}
var Cached = class {
	constructor(getter) {
		this._getter = getter;
		this._value = void 0;
	}
	get value() {
		const getter = this._getter;
		if (getter !== void 0) {
			this._value = getter();
			this._getter = void 0;
		}
		return this._value;
	}
};
function cached(getter) {
	return new Cached(getter);
}
function nullish(input) {
	return input === null || input === void 0;
}
function cleanRegex(source) {
	const start = source.startsWith("^") ? 1 : 0;
	const end = source.endsWith("$") ? source.length - 1 : source.length;
	return source.slice(start, end);
}
function floatSafeRemainder(val, step) {
	const ratio = val / step;
	const roundedRatio = Math.round(ratio);
	const tolerance = 4 * Number.EPSILON * Math.max(Math.abs(ratio), 1);
	if (Math.abs(ratio - roundedRatio) < tolerance) return 0;
	return ratio - roundedRatio;
}
function assignProp(target, prop, value) {
	Object.defineProperty(target, prop, {
		value,
		writable: true,
		enumerable: true,
		configurable: true
	});
}
/**
* Whichever object a def's `shape` currently answers from: the one the caller passed until the first read, the frozen copy after it.
*
* Its keys and descriptors read without invoking anything, which is what lets a discriminated union check its discriminator, and the cycle walk read a shape, without resolving a getter that references the schema being constructed. A def that answers `shape` from an accessor of its own has none.
*/
function rawShape(def) {
	const desc = Object.getOwnPropertyDescriptor(def, "shape");
	return desc?.get ? desc.get.raw : desc?.value;
}
function sourceShape(schema) {
	return rawShape(schema._zod.def) ?? schema._zod.def.shape;
}
function deferProp(target, key, getter) {
	Object.defineProperty(target, key, {
		get() {
			const value = getter();
			assignProp(this, key, value);
			return value;
		},
		enumerable: true,
		configurable: true
	});
}
function putProp(target, key, value) {
	if (key in target) assignProp(target, key, value);
	else target[key] = value;
}
/**
* Copies `keys` of `source`'s shape onto `target`, each value passed through `wrap`.
*
* A key the source has resolved is copied through now, so the derived shape states it outright and nothing has to resolve it to learn what it holds. A key the source still defers stays deferred, and reads back through the source's own `shape`, so it resolves once and both shapes get that one schema.
*/
function mirrorShape(target, source, keys, wrap) {
	const raw = sourceShape(source);
	for (const key of keys) {
		const desc = Object.getOwnPropertyDescriptor(raw, key);
		if (!desc.enumerable) continue;
		if (desc.get) deferProp(target, key, () => {
			const value = source._zod.def.shape[key];
			return wrap ? wrap(value, key) : value;
		});
		else putProp(target, key, wrap ? wrap(desc.value, key) : desc.value);
	}
}
function mirrorProps(target, source) {
	for (const key of Reflect.ownKeys(source)) {
		const desc = Object.getOwnPropertyDescriptor(source, key);
		if (!desc.enumerable) continue;
		if (desc.get) deferProp(target, key, () => source[key]);
		else putProp(target, key, desc.value);
	}
}
function mergeDefs(...defs) {
	const mergedDescriptors = {};
	for (const def of defs) {
		const descriptors = Object.getOwnPropertyDescriptors(def);
		Object.assign(mergedDescriptors, descriptors);
	}
	return Object.defineProperties({}, mergedDescriptors);
}
function esc(str) {
	return JSON.stringify(str);
}
function slugify(input) {
	return input.toLowerCase().trim().replace(/[^\w\s-]/g, "").replace(/[\s_-]+/g, "-").replace(/^-+|-+$/g, "");
}
var captureStackTrace = "captureStackTrace" in Error ? Error.captureStackTrace : (..._args) => {};
function isObject(data) {
	return typeof data === "object" && data !== null && !Array.isArray(data);
}
var allowsEval = /* @__PURE__*/ cached(() => {
	if (globalConfig.jitless) return false;
	if (typeof navigator !== "undefined" && navigator?.userAgent?.includes("Cloudflare")) return false;
	try {
		new Function("");
		return true;
	} catch (_) {
		return false;
	}
});
function isPlainObject(o) {
	if (isObject(o) === false) return false;
	const ctor = o.constructor;
	if (ctor === void 0) return true;
	if (typeof ctor !== "function") return true;
	const prot = ctor.prototype;
	if (isObject(prot) === false) return false;
	if (Object.prototype.hasOwnProperty.call(prot, "isPrototypeOf") === false) return false;
	return true;
}
function shallowClone(o) {
	if (isPlainObject(o)) return { ...o };
	if (Array.isArray(o)) return [...o];
	if (o instanceof Map) return new Map(o);
	if (o instanceof Set) return new Set(o);
	return o;
}
var propertyKeyTypes = /* @__PURE__*/ new Set([
	"string",
	"number",
	"symbol"
]);
function escapeRegex(str) {
	return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function clone(inst, def, params) {
	const cl = new inst._zod.constr(def ?? inst._zod.def);
	if (!def || params?.parent) cl._zod.parent = inst;
	return cl;
}
function normalizeParams(_params) {
	const params = _params;
	if (!params) return {};
	if (typeof params === "string") return { error: () => params };
	if (params?.message !== void 0) {
		if (params?.error !== void 0) throw new Error("Cannot specify both `message` and `error` params");
		params.error = params.message;
	}
	delete params.message;
	if (typeof params.error === "string") return {
		...params,
		error: () => params.error
	};
	return params;
}
function stringifyPrimitive(value) {
	if (typeof value === "bigint") return value.toString() + "n";
	if (typeof value === "string") return `"${value}"`;
	return `${value}`;
}
function optionalKeys(shape) {
	return Object.keys(shape).filter((k) => {
		return shape[k]._zod.optin !== void 0 && shape[k]._zod.optout === "optional";
	});
}
var NUMBER_FORMAT_RANGES = /*@__PURE__*/ (() => ({
	safeint: [Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER],
	int32: [-0x80000000, 0x7fffffff],
	uint32: [0, 0xffffffff],
	float32: [-34028234663852886e22, 34028234663852886e22],
	float64: [-Number.MAX_VALUE, Number.MAX_VALUE]
}))();
var BIGINT_FORMAT_RANGES = {
	int64: [/* @__PURE__*/ BigInt("-9223372036854775808"), /* @__PURE__*/ BigInt("9223372036854775807")],
	uint64: [/* @__PURE__*/ BigInt(0), /* @__PURE__*/ BigInt("18446744073709551615")]
};
function pick(schema, mask) {
	const currDef = schema._zod.def;
	const checks = currDef.checks;
	if (checks && checks.length > 0) throw new Error(".pick() cannot be used on object schemas containing refinements");
	const newShape = {};
	mirrorShape(newShape, schema, maskedKeys(schema, mask));
	return clone(schema, mergeDefs(currDef, {
		shape: newShape,
		checks: []
	}));
}
function maskedKeys(schema, mask) {
	const raw = sourceShape(schema);
	const keys = [];
	for (const key of Reflect.ownKeys(mask)) {
		if (!Object.getOwnPropertyDescriptor(raw, key)?.enumerable) throw new Error(`Unrecognized key: "${String(key)}"`);
		if (mask[key]) keys.push(key);
	}
	return keys;
}
function omit(schema, mask) {
	const currDef = schema._zod.def;
	const checks = currDef.checks;
	if (checks && checks.length > 0) throw new Error(".omit() cannot be used on object schemas containing refinements");
	const omitted = new Set(maskedKeys(schema, mask));
	const newShape = {};
	mirrorShape(newShape, schema, Reflect.ownKeys(sourceShape(schema)).filter((key) => !omitted.has(key)));
	return clone(schema, mergeDefs(currDef, {
		shape: newShape,
		checks: []
	}));
}
function extend(schema, shape) {
	if (!isPlainObject(shape)) throw new Error("Invalid input to extend: expected a plain object");
	const checks = schema._zod.def.checks;
	if (checks && checks.length > 0) {
		const existingShape = sourceShape(schema);
		for (const key of Reflect.ownKeys(shape)) if (Object.getOwnPropertyDescriptor(existingShape, key) !== void 0) throw new Error("Cannot overwrite keys on object schemas containing refinements. Use `.safeExtend()` instead.");
	}
	return clone(schema, mergeDefs(schema._zod.def, { shape: extended(schema, shape) }));
}
function extended(schema, shape) {
	const newShape = {};
	mirrorShape(newShape, schema, Reflect.ownKeys(sourceShape(schema)));
	mirrorProps(newShape, shape);
	return newShape;
}
function safeExtend(schema, shape) {
	if (!isPlainObject(shape)) throw new Error("Invalid input to safeExtend: expected a plain object");
	return clone(schema, mergeDefs(schema._zod.def, { shape: extended(schema, shape) }));
}
function merge(a, b) {
	if (!b?._zod?.def) throw new Error("Invalid input to merge: expected an object schema. To merge a plain shape, use `.extend()`.");
	if (a._zod.def.checks?.length) throw new Error(".merge() cannot be used on object schemas containing refinements. Use .safeExtend() instead.");
	const newShape = {};
	mirrorShape(newShape, a, Reflect.ownKeys(sourceShape(a)));
	mirrorShape(newShape, b, Reflect.ownKeys(sourceShape(b)));
	return clone(a, mergeDefs(a._zod.def, {
		shape: newShape,
		get catchall() {
			return b._zod.def.catchall;
		},
		checks: b._zod.def.checks ?? []
	}));
}
function partial(Class, schema, mask, name = "partial") {
	const checks = schema._zod.def.checks;
	if (checks && checks.length > 0) throw new Error(`.${name}() cannot be used on object schemas containing refinements`);
	const selected = mask ? new Set(maskedKeys(schema, mask)) : void 0;
	const newShape = {};
	mirrorShape(newShape, schema, Reflect.ownKeys(sourceShape(schema)), Class && ((value, key) => selected && !selected.has(key) ? value : new Class({
		type: "optional",
		innerType: value
	})));
	return clone(schema, mergeDefs(schema._zod.def, {
		shape: newShape,
		checks: []
	}));
}
function required(Class, schema, mask) {
	const selected = mask ? new Set(maskedKeys(schema, mask)) : void 0;
	const newShape = {};
	mirrorShape(newShape, schema, Reflect.ownKeys(sourceShape(schema)), (value, key) => selected && !selected.has(key) ? value : new Class({
		type: "nonoptional",
		innerType: value
	}));
	return clone(schema, mergeDefs(schema._zod.def, { shape: newShape }));
}
function aborted(x, startIndex = 0) {
	if (x.aborted === true) return true;
	for (let i = startIndex; i < x.issues.length; i++) if (x.issues[i]?.continue !== true) return true;
	return false;
}
function explicitlyAborted(x, startIndex = 0) {
	if (x.aborted === true) return true;
	for (let i = startIndex; i < x.issues.length; i++) if (x.issues[i]?.continue === false) return true;
	return false;
}
function prefixIssues(path, issues) {
	return issues.map((iss) => {
		var _a;
		(_a = iss).path ?? (_a.path = []);
		iss.path.unshift(path);
		return iss;
	});
}
function unwrapMessage(message) {
	return typeof message === "string" ? message : message?.message;
}
/** The leading size checks of `defChecks` that set an upper bound, each paired with it. */
function sizeCaps(defChecks) {
	const caps = [];
	for (const ch of defChecks ?? []) {
		const d = ch._zod.def;
		if (!/_(length|size)$|_equals$/.test(d.check)) break;
		const max = d.maximum ?? d.length ?? d.size;
		if (max >= 0) caps.push([max, ch]);
	}
	return caps;
}
function attachSchema(issues, start, inst) {
	var _a;
	for (let i = start; i < issues.length; i++) (_a = issues[i]).schema ?? (_a.schema = inst);
}
function finalizeIssue(iss, ctx, config) {
	var _a;
	const traits = iss.inst?._zod?.traits;
	if (traits?.has("$ZodType")) {
		if (traits.has("$ZodCheck")) (_a = iss).schema ?? (_a.schema = iss.inst);
		else iss.schema = iss.inst;
	}
	const schemaError = iss.schema !== iss.inst ? iss.schema?._zod.def?.error : void 0;
	const message = iss.message ? iss.message : unwrapMessage(iss.inst?._zod.def?.error?.(iss)) ?? unwrapMessage(schemaError?.(iss)) ?? unwrapMessage(ctx?.error?.(iss)) ?? unwrapMessage(config.customError?.(iss)) ?? unwrapMessage(config.localeError?.(iss)) ?? "Invalid input";
	const full = {};
	for (const k of Object.keys(iss)) {
		if (k === "inst" || k === "schema" || k === "continue" || k === "input" || k === "__proto__") continue;
		full[k] = iss[k];
	}
	full.path ?? (full.path = []);
	full.message = message;
	if (ctx?.reportInput) full.input = iss.input;
	return full;
}
var highSurrogate = /[\uD800-\uDBFF]/;
function codePointLength(str) {
	const units = str.length;
	if (!highSurrogate.test(str)) return units;
	let count = units;
	for (let i = 0; i < units - 1; i++) if ((str.charCodeAt(i) & 64512) === 55296 && (str.charCodeAt(i + 1) & 64512) === 56320) {
		count--;
		i++;
	}
	return count;
}
function getLengthableOrigin(input) {
	if (Array.isArray(input)) return "array";
	if (typeof input === "string") return "string";
	return "unknown";
}
function parsedType(data) {
	const t = typeof data;
	switch (t) {
		case "number": return Number.isNaN(data) ? "nan" : "number";
		case "object": {
			if (data === null) return "null";
			if (Array.isArray(data)) return "array";
			const obj = data;
			if (obj && Object.getPrototypeOf(obj) !== Object.prototype && "constructor" in obj && obj.constructor) return obj.constructor.name;
		}
	}
	return t;
}
function issue(...args) {
	const [iss, input, inst] = args;
	if (typeof iss === "string") return {
		message: iss,
		code: "custom",
		input,
		inst
	};
	return { ...iss };
}
/**
* Installs a trait's members on its prototype. Each value builds that member for the instance on first read; the built value shadows the accessor as an own property, so a detached `const { parse } = schema` keeps working.
*
* Call this from a `proto` initializer, which runs once per prototype — never per instance.
*/
function members(proto, table) {
	for (const key in table) {
		const desc = Object.getOwnPropertyDescriptor(table, key);
		if (desc.get) Object.defineProperty(proto, key, {
			...desc,
			enumerable: false
		});
		else defineBound(proto, key, desc.value);
	}
}
/** Shadows a prototype member with an own value, so a getter that builds from the instance runs once. */
function own(inst, key, value, enumerable = true) {
	Object.defineProperty(inst, key, {
		configurable: true,
		writable: true,
		enumerable,
		value
	});
	return value;
}
/** Like {@link own}, for a member that was never an own data property and has to stay out of `Object.keys`. */
function hide(inst, key, value) {
	return own(inst, key, value, false);
}
/** Adds members a table derives from the instance: each builds on first read and shadows as own data, and assignment shadows the same way, as when these were own properties. */
/* @__NO_SIDE_EFFECTS__ */
function derived(computes, table) {
	for (const key in computes) {
		const compute = computes[key];
		Object.defineProperty(table, key, {
			configurable: true,
			enumerable: true,
			get() {
				return own(this, key, compute(this));
			},
			set(value) {
				own(this, key, value);
			}
		});
	}
	return table;
}
function defineBound(proto, key, fn) {
	Object.defineProperty(proto, key, {
		configurable: true,
		get() {
			return this == null ? fn : own(this, key, fn.bind(this));
		},
		set(value) {
			own(this, key, value);
		}
	});
}
/** Returns the prototype to install on, or `undefined` if this group is already installed on it. */
function claim(inst, sentinel) {
	const proto = Object.getPrototypeOf(inst);
	return sentinel in proto ? void 0 : proto;
}
var installing;
var broke = false;
var breaker = {
	configurable: true,
	get() {
		broke = true;
	}
};
/**
* Installs a lazily-derived internal on the `_zod` prototype of `inst`'s
* constructor, computed from the internals object itself and cached there on
* first read. One accessor per constructor rather than one per instance.
*/
function defineLazyInternal(inst, key, compute) {
	const proto = Object.getPrototypeOf(inst._zod);
	if (key in proto && installing !== inst._zod) {
		installing = void 0;
		return;
	}
	installing = inst._zod;
	Object.defineProperty(proto, key, {
		configurable: true,
		get() {
			Object.defineProperty(this, key, breaker);
			const outer = broke;
			broke = false;
			try {
				const value = compute(this);
				if (broke) delete this[key];
				else Object.defineProperty(this, key, {
					configurable: true,
					writable: true,
					value
				});
				broke = broke || outer;
				return value;
			} catch (err) {
				delete this[key];
				broke = broke || outer;
				throw err;
			}
		},
		set(value) {
			Object.defineProperty(this, key, {
				configurable: true,
				writable: true,
				value
			});
		}
	});
}
/**
* Installs `key` on `inst`'s prototype, computed by `make` on first read and cached there as an own
* data property. One accessor per constructor rather than one per instance, because an own accessor
* puts every instance after the first into v8 dictionary mode. The key doubles as the sentinel.
*/
function installLazyProp(inst, key, make, enumerable) {
	const proto = claim(inst, key);
	if (!proto) return;
	Object.defineProperty(proto, key, {
		configurable: true,
		get() {
			const desc = {
				configurable: true,
				writable: true,
				enumerable,
				value: void 0
			};
			Object.defineProperty(this, key, desc);
			desc.value = make(this);
			Object.defineProperty(this, key, desc);
			return desc.value;
		},
		set(value) {
			Object.defineProperty(this, key, {
				configurable: true,
				writable: true,
				enumerable,
				value
			});
		}
	});
}
/** Marks the thunk `_catch` synthesises for a constant catch value. `Function.length` cannot tell that thunk from a user callback — rest and defaulted parameters both report arity 0 — and a user callback reads `ctx.error`, whose issues only finalize correctly against the caller's per-parse error map. Provenance can say what arity cannot. A plain string key rather than `Symbol.for`, whose call at module scope no bundler can prove pure — the same shape that anchored `urlCanParse` into every build. */
var CONSTANT_CATCH = "~constantCatch";
/** Wraps a constant catch value in a thunk tagged with {@link CONSTANT_CATCH}. */
function constantCatch(value) {
	const fn = () => value;
	fn[CONSTANT_CATCH] = true;
	return fn;
}
// ../../node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/core/core.js
var _a$1;
var _zodDesc = {
	value: void 0,
	enumerable: false
};
var _E = "captureStackTrace" in Error ? Error : null;
function newError(Definition) {
	const E = _E;
	if (E) {
		const saved = E.stackTraceLimit;
		if (typeof saved === "number") {
			try {
				E.stackTraceLimit = 0;
			} catch {
				_E = null;
				return new Definition();
			}
			try {
				return new Definition();
			} finally {
				E.stackTraceLimit = saved;
			}
		}
	}
	return new Definition();
}
/* @__NO_SIDE_EFFECTS__ */
function $constructor(name, initializer, proto, params) {
	const zodProto = {};
	function Internals(def) {
		this.def = def;
		this.constr = _;
		this.traits = /* @__PURE__ */ new Set();
	}
	Internals.prototype = zodProto;
	const protoMembers = proto;
	const initialized = protoMembers && /* @__PURE__ */ new WeakSet();
	function init(inst, def) {
		if (!inst._zod) {
			_zodDesc.value = new Internals(def);
			try {
				Object.defineProperty(inst, "_zod", _zodDesc);
			} finally {
				_zodDesc.value = void 0;
			}
		} else if (inst._zod.traits.has(name)) return;
		inst._zod.traits.add(name);
		initializer(inst, def);
		if (initialized) {
			const own = Object.getPrototypeOf(inst);
			const ctorProto = inst._zod.constr.prototype;
			let up = own;
			while (up && up !== ctorProto) up = Object.getPrototypeOf(up);
			const target = up ?? own;
			if (!initialized.has(target)) {
				initialized.add(target);
				members(target, protoMembers);
			}
		}
		const proto = _.prototype;
		for (const k in proto) {
			if (!Object.prototype.hasOwnProperty.call(proto, k)) continue;
			if (!(k in inst)) inst[k] = proto[k].bind(inst);
		}
	}
	const Parent = params?.Parent ?? Object;
	class Definition extends Parent {}
	Object.defineProperty(Definition, "name", { value: name });
	function _(def) {
		const inst = params?.Parent ? newError(Definition) : this;
		init(inst, def);
		const deferred = inst._zod.deferred;
		if (deferred) {
			for (const fn of deferred) fn();
			inst._zod.deferred = void 0;
		}
		const pp = globalThis.__zod_globalConfig?.postProcessor;
		if (pp) pp(inst);
		return inst;
	}
	Object.defineProperty(_, "init", { value: init });
	Object.defineProperty(_, Symbol.hasInstance, { value: (inst) => {
		if (params?.Parent && inst instanceof params.Parent) return true;
		return inst?._zod?.traits?.has(name);
	} });
	Object.defineProperty(_, "name", { value: name });
	return _;
}
var $ZodAsyncError = class extends Error {
	constructor() {
		super(`Encountered Promise during synchronous parse. Use .parseAsync() instead.`);
	}
};
var $ZodEncodeError = class extends Error {
	constructor(name) {
		super(`Encountered unidirectional transform during encode: ${name}`);
		this.name = "ZodEncodeError";
	}
};
(_a$1 = globalThis).__zod_globalConfig ?? (_a$1.__zod_globalConfig = {});
var globalConfig = globalThis.__zod_globalConfig;
function config(newConfig) {
	if (newConfig) Object.assign(globalConfig, newConfig);
	return globalConfig;
}
// ../../node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/core/errors.js
function _getMessage() {
	const internals = this._zod;
	internals.message ?? (internals.message = JSON.stringify(internals.def, jsonStringifyReplacer, 2));
	return internals.message;
}
function _setMessage(value) {
	this._zod.message = value;
}
var _messageDesc = {
	get: _getMessage,
	set: _setMessage,
	enumerable: true,
	configurable: true
};
var _issuesDesc = {
	value: void 0,
	enumerable: false
};
var _installedToString = /* @__PURE__ */ new WeakSet([Object.prototype, Error.prototype]);
var initializer$1 = (inst, def) => {
	inst.name = "$ZodError";
	_issuesDesc.value = def;
	Object.defineProperty(inst, "issues", _issuesDesc);
	_issuesDesc.value = void 0;
	Object.defineProperty(inst, "message", _messageDesc);
	const proto = Object.getPrototypeOf(inst);
	if (!_installedToString.has(proto)) {
		_installedToString.add(proto);
		Object.defineProperty(proto, "toString", {
			configurable: true,
			enumerable: false,
			get() {
				const value = () => this.message;
				Object.defineProperty(this, "toString", {
					value,
					configurable: true,
					writable: true
				});
				return value;
			},
			set(value) {
				Object.defineProperty(this, "toString", {
					value,
					configurable: true,
					writable: true
				});
			}
		});
	}
};
var $ZodError = /* @__PURE__ */ $constructor("$ZodError", initializer$1);
/** Get-or-create `obj[key]` as an own data property. A path segment naming an inherited member
* ("toString", "constructor") would otherwise read through to the prototype, and assigning
* "__proto__" would hit the setter instead of creating a key. */
function node(obj, key, make) {
	if (!Object.prototype.hasOwnProperty.call(obj, key)) {
		if (key === "__proto__") Object.defineProperty(obj, key, {
			value: make(),
			writable: true,
			enumerable: true,
			configurable: true
		});
		else obj[key] = make();
	}
	return obj[key];
}
function flattenError(error, mapper = (issue) => issue.message) {
	const fieldErrors = {};
	const formErrors = [];
	for (const sub of error.issues) if (sub.path.length > 0) node(fieldErrors, sub.path[0], () => []).push(mapper(sub));
	else formErrors.push(mapper(sub));
	return {
		formErrors,
		fieldErrors
	};
}
function formatError(error, mapper = (issue) => issue.message) {
	const fieldErrors = { _errors: [] };
	const processError = (error, path = []) => {
		for (const issue of error.issues) if (issue.code === "invalid_union" && issue.errors.length) issue.errors.map((issues) => processError({ issues }, [...path, ...issue.path]));
		else if (issue.code === "invalid_key") processError({ issues: issue.issues }, [...path, ...issue.path]);
		else if (issue.code === "invalid_element") processError({ issues: issue.issues }, [...path, ...issue.path]);
		else {
			const fullpath = [...path, ...issue.path];
			if (fullpath.length === 0) fieldErrors._errors.push(mapper(issue));
			else {
				let curr = fieldErrors;
				let i = 0;
				while (i < fullpath.length) {
					const el = fullpath[i];
					const terminal = i === fullpath.length - 1;
					if (el === "_errors") {
						if (terminal) curr._errors.push(mapper(issue));
						i++;
						continue;
					}
					if (!Object.prototype.hasOwnProperty.call(curr, el)) Object.defineProperty(curr, el, {
						value: { _errors: [] },
						enumerable: true,
						writable: true,
						configurable: true
					});
					const node = curr[el];
					if (terminal) node._errors.push(mapper(issue));
					curr = node;
					i++;
				}
			}
		}
	};
	processError(error);
	return fieldErrors;
}
// ../../node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/core/parse.js
function finalizeParams(callee, params) {
	return {
		callee: params?.callee ?? callee,
		Err: params?.Err
	};
}
var _parse = (_Err) => {
	const fn = (schema, value, _ctx, _params) => {
		const ctx = _ctx ? {
			..._ctx,
			async: false
		} : { async: false };
		const result = schema._zod.run({
			value,
			issues: []
		}, ctx);
		if (result instanceof Promise) throw new $ZodAsyncError();
		if (result.issues.length) {
			const e = new ((_params?.Err) ?? _Err)(result.issues.map((iss) => finalizeIssue(iss, ctx, config())));
			captureStackTrace(e, _params?.callee ?? fn);
			throw e;
		}
		return result.value;
	};
	return fn;
};
var _parseAsync = (_Err) => {
	const fn = async (schema, value, _ctx, params) => {
		const ctx = _ctx ? {
			..._ctx,
			async: true
		} : { async: true };
		let result = schema._zod.run({
			value,
			issues: []
		}, ctx);
		if (result instanceof Promise) result = await result;
		if (result.issues.length) {
			const e = new ((params?.Err) ?? _Err)(result.issues.map((iss) => finalizeIssue(iss, ctx, config())));
			captureStackTrace(e, params?.callee ?? fn);
			throw e;
		}
		return result.value;
	};
	return fn;
};
var _safeParse = (_Err) => (schema, value, _ctx) => {
	const ctx = _ctx ? {
		..._ctx,
		async: false
	} : { async: false };
	const result = schema._zod.run({
		value,
		issues: []
	}, ctx);
	if (result instanceof Promise) throw new $ZodAsyncError();
	return result.issues.length ? failure(_Err, result.issues, ctx) : {
		success: true,
		data: result.value
	};
};
function failure(Err, issues, ctx) {
	let error;
	return {
		success: false,
		get error() {
			if (!error) {
				error = new Err(issues.map((iss) => finalizeIssue(iss, ctx, config())));
				issues = void 0;
				ctx = void 0;
			}
			return error;
		},
		set error(e) {
			error = e;
			issues = void 0;
			ctx = void 0;
		}
	};
}
var _safeParseAsync = (_Err) => async (schema, value, _ctx) => {
	const ctx = _ctx ? {
		..._ctx,
		async: true
	} : { async: true };
	let result = schema._zod.run({
		value,
		issues: []
	}, ctx);
	if (result instanceof Promise) result = await result;
	return result.issues.length ? failure(_Err, result.issues, ctx) : {
		success: true,
		data: result.value
	};
};
var COMPILE_INVALID = /* @__PURE__ */ Symbol.for("zod.compile.invalid");
var COMPILE_FALLBACK = /* @__PURE__ */ Symbol.for("zod.compile.fallback");
var validate = ((schema, value, _ctx) => {
	const validator = schema._zod.bag.validator;
	if (validator !== void 0) {
		if (validator(value) !== COMPILE_INVALID) return true;
		if (validator.definite === true && _ctx === void 0) return false;
	}
	return validateFallback(schema, value, _ctx);
});
function validateFallback(schema, value, _ctx) {
	const ctx = _ctx ? {
		..._ctx,
		async: false,
		abortEarly: true
	} : {
		async: false,
		abortEarly: true
	};
	const fallbackRun = schema._zod.bag.fallbackRun;
	let result;
	if (fallbackRun) {
		ctx[COMPILE_FALLBACK] = true;
		result = fallbackRun({
			value,
			issues: []
		}, ctx);
	} else result = schema._zod.run({
		value,
		issues: []
	}, ctx);
	if (result instanceof Promise) throw new $ZodAsyncError();
	return result.issues.length === 0;
}
var validateAsync$1 = async (schema, value, _ctx) => {
	const ctx = _ctx ? {
		..._ctx,
		async: true,
		abortEarly: true
	} : {
		async: true,
		abortEarly: true
	};
	let result = schema._zod.run({
		value,
		issues: []
	}, ctx);
	if (result instanceof Promise) result = await result;
	return result.issues.length === 0;
};
var _encode = (_Err) => {
	const parse = _parse(_Err);
	const fn = (schema, value, _ctx, _params) => {
		const ctx = _ctx ? {
			..._ctx,
			direction: "backward"
		} : { direction: "backward" };
		return parse(schema, value, ctx, finalizeParams(fn, _params));
	};
	return fn;
};
var _decode = (_Err) => {
	const parse = _parse(_Err);
	const fn = (schema, value, _ctx, _params) => {
		return parse(schema, value, _ctx, finalizeParams(fn, _params));
	};
	return fn;
};
var _encodeAsync = (_Err) => {
	const parseAsync = _parseAsync(_Err);
	const fn = async (schema, value, _ctx, _params) => {
		const ctx = _ctx ? {
			..._ctx,
			direction: "backward"
		} : { direction: "backward" };
		return await parseAsync(schema, value, ctx, finalizeParams(fn, _params));
	};
	return fn;
};
var _decodeAsync = (_Err) => {
	const parseAsync = _parseAsync(_Err);
	const fn = async (schema, value, _ctx, _params) => {
		return await parseAsync(schema, value, _ctx, finalizeParams(fn, _params));
	};
	return fn;
};
var _safeEncode = (_Err) => (schema, value, _ctx) => {
	const ctx = _ctx ? {
		..._ctx,
		direction: "backward"
	} : { direction: "backward" };
	return _safeParse(_Err)(schema, value, ctx);
};
var _safeDecode = (_Err) => (schema, value, _ctx) => {
	return _safeParse(_Err)(schema, value, _ctx);
};
var _safeEncodeAsync = (_Err) => async (schema, value, _ctx) => {
	const ctx = _ctx ? {
		..._ctx,
		direction: "backward"
	} : { direction: "backward" };
	return _safeParseAsync(_Err)(schema, value, ctx);
};
var _safeDecodeAsync = (_Err) => async (schema, value, _ctx) => {
	return _safeParseAsync(_Err)(schema, value, _ctx);
};
// ../../node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/core/regexes.js
/**
* @deprecated CUID v1 is deprecated by its authors due to information leakage
* (timestamps embedded in the id). Use {@link cuid2} instead.
* See https://github.com/paralleldrive/cuid.
*/
var cuid = /^[cC][0-9a-z]{6,}$/;
var cuid2 = /^[0-9a-z]+$/;
var ulid = /^[0-7][0-9A-HJKMNP-TV-Za-hjkmnp-tv-z]{25}$/;
var xid = /^[0-9a-vA-V]{20}$/;
var ksuid = /^[A-Za-z0-9]{27}$/;
var nanoid = /^[a-zA-Z0-9_-]{21}$/;
function nanoidOfLength(length) {
	return new RegExp(`^[a-zA-Z0-9_-]{${length}}$`);
}
/** ISO 8601-1 duration regex. Does not support the 8601-2 extensions like negative durations or fractional/negative components. */
var duration = /^P(?:(\d+W)|(?!.*W)(?=\d|T\d)(\d+Y)?(\d+M)?(\d+D)?(T(?=\d)(\d+H)?(\d+M)?(\d+([.,]\d+)?S)?)?)$/;
/** A regex for any UUID-like identifier: 8-4-4-4-12 hex pattern */
var guid = /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$/;
/** Returns a regex for validating an RFC 9562/4122 UUID.
*
* @param version Optionally specify a version 1-8. If no version is specified, all versions are supported. */
var uuid$2 = (version) => {
	if (!version) return /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/;
	return new RegExp(`^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-${version}[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12})$`);
};
/** Practical email validation */
var email = /^(?:[A-Za-z0-9_'+\-]+\.)*[A-Za-z0-9_'+\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\-]*\.)+[A-Za-z]{2,}$/;
var _emoji$1 = `^(?=[\\s\\S]*[\\p{Extended_Pictographic}\\p{Regional_Indicator}\\u20E3])[\\p{Extended_Pictographic}\\p{Emoji_Component}]+$`;
function emoji() {
	return new RegExp(_emoji$1, "u");
}
var ipv4 = /^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])$/;
var ipv6 = /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:))$/;
var cidrv4 = /^((25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\.){3}(25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9][0-9]|[0-9])\/([0-9]|[1-2][0-9]|3[0-2])$/;
var cidrv6 = /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:))\/(12[0-8]|1[01][0-9]|[1-9]?[0-9])$/;
var base64 = /^$|^(?:[0-9a-zA-Z+/]{4})*(?:(?:[0-9a-zA-Z+/]{2}==)|(?:[0-9a-zA-Z+/]{3}=))?$/;
var base64url = /^(?:[A-Za-z0-9_-]{4})*(?:[A-Za-z0-9_-]{2,3})?$/;
var httpProtocol = /^https?$/;
var e164 = /^\+[1-9]\d{6,14}$/;
var dateSource = `(?:(?:\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\\d|30)|(?:02)-(?:0[1-9]|1\\d|2[0-8])))`;
/** Anchors a pattern source. The interpolation lives here rather than at the call site because
* esbuild will not drop a `@__PURE__` call whose own argument interpolates a variable, but it
* will drop `anchor(dateSource)`. Keeping it inline pinned `date` into every bundle. */
function anchor(source) {
	return new RegExp(`^${source}$`);
}
var date$2 = /*@__PURE__*/ anchor(dateSource);
function timeSource(args) {
	const hhmm = `(?:[01]\\d|2[0-3]):[0-5]\\d`;
	return typeof args.precision === "number" ? args.precision === -1 ? `${hhmm}` : args.precision === 0 ? `${hhmm}:[0-5]\\d` : `${hhmm}:[0-5]\\d\\.\\d{${args.precision}}` : args.seconds ? `${hhmm}:[0-5]\\d(?:\\.\\d+)?` : `${hhmm}(?::[0-5]\\d(?:\\.\\d+)?)?`;
}
function time$2(args) {
	return new RegExp(`^${timeSource(args)}$`);
}
function datetime$1(args) {
	const opts = ["Z"];
	if (args.offset) opts.push(`([+-](?:[01]\\d|2[0-3]):[0-5]\\d)`);
	const qualified = `${timeSource({
		precision: args.precision,
		seconds: true
	})}(?:${opts.join("|")})`;
	const timeRegex = args.local ? `${qualified}|${timeSource({ precision: args.precision })}` : qualified;
	return new RegExp(`^${dateSource}T(?:${timeRegex})$`);
}
var anyString = /^[\s\S]{0,}$/;
var integer$1 = /^-?\d+$/;
var number$1 = /^-?\d+(?:\.\d+)?$/;
var boolean$1 = /^(?:true|false)$/i;
var lowercase = /^[^A-Z]*$/;
var uppercase = /^[^a-z]*$/;
// ../../node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/core/checks.js
var $ZodCheck = /*@__PURE__*/ $constructor("$ZodCheck", (inst, def) => {
	var _a;
	inst._zod ?? (inst._zod = {});
	inst._zod.def = def;
	(_a = inst._zod).onattach ?? (_a.onattach = []);
});
/** Default `when` for length-based checks: run only on non-nullish values with a `length`. */
var _whenHasLength = (payload) => {
	const val = payload.value;
	return !nullish(val) && val.length !== void 0;
};
var numericOriginMap = {
	number: "number",
	bigint: "bigint",
	object: "date"
};
var $ZodCheckLessThan = /*@__PURE__*/ $constructor("$ZodCheckLessThan", (inst, def) => {
	$ZodCheck.init(inst, def);
	const origin = numericOriginMap[typeof def.value];
	inst._zod.check = (payload) => {
		if (def.inclusive ? payload.value <= def.value : payload.value < def.value) return;
		payload.issues.push({
			origin: numericOriginMap[typeof payload.value] ?? origin,
			code: "too_big",
			maximum: typeof def.value === "object" ? def.value.getTime() : def.value,
			input: payload.value,
			inclusive: def.inclusive,
			inst,
			continue: !def.abort
		});
	};
});
var $ZodCheckGreaterThan = /*@__PURE__*/ $constructor("$ZodCheckGreaterThan", (inst, def) => {
	$ZodCheck.init(inst, def);
	const origin = numericOriginMap[typeof def.value];
	inst._zod.check = (payload) => {
		if (def.inclusive ? payload.value >= def.value : payload.value > def.value) return;
		payload.issues.push({
			origin: numericOriginMap[typeof payload.value] ?? origin,
			code: "too_small",
			minimum: typeof def.value === "object" ? def.value.getTime() : def.value,
			input: payload.value,
			inclusive: def.inclusive,
			inst,
			continue: !def.abort
		});
	};
});
var $ZodCheckMultipleOf = /*@__PURE__*/ $constructor("$ZodCheckMultipleOf", (inst, def) => {
	$ZodCheck.init(inst, def);
	inst._zod.check = (payload) => {
		if (typeof payload.value !== typeof def.value) throw new Error("Cannot mix number and bigint in multiple_of check.");
		if (typeof payload.value === "bigint" ? def.value !== BigInt(0) && payload.value % def.value === BigInt(0) : floatSafeRemainder(payload.value, def.value) === 0) return;
		payload.issues.push({
			origin: typeof payload.value,
			code: "not_multiple_of",
			divisor: def.value,
			input: payload.value,
			inst,
			continue: !def.abort
		});
	};
});
var $ZodCheckNumberFormat = /*@__PURE__*/ $constructor("$ZodCheckNumberFormat", (inst, def) => {
	$ZodCheck.init(inst, def);
	def.format = def.format || "float64";
	const isInt = def.format?.includes("int");
	const origin = isInt ? "int" : "number";
	const [minimum, maximum] = NUMBER_FORMAT_RANGES[def.format];
	inst._zod.check = (payload) => {
		const input = payload.value;
		if (isInt) {
			if (!Number.isInteger(input)) {
				payload.issues.push({
					expected: origin,
					format: def.format,
					code: "invalid_type",
					continue: false,
					input,
					inst
				});
				return;
			}
			if (!Number.isSafeInteger(input)) {
				if (input > 0) payload.issues.push({
					input,
					code: "too_big",
					maximum: Number.MAX_SAFE_INTEGER,
					note: "Integers must be within the safe integer range.",
					inst,
					origin,
					inclusive: true,
					continue: !def.abort
				});
				else payload.issues.push({
					input,
					code: "too_small",
					minimum: Number.MIN_SAFE_INTEGER,
					note: "Integers must be within the safe integer range.",
					inst,
					origin,
					inclusive: true,
					continue: !def.abort
				});
				return;
			}
		}
		if (input < minimum) payload.issues.push({
			origin: "number",
			input,
			code: "too_small",
			minimum,
			inclusive: true,
			inst,
			continue: !def.abort
		});
		if (input > maximum) payload.issues.push({
			origin: "number",
			input,
			code: "too_big",
			maximum,
			inclusive: true,
			inst,
			continue: !def.abort
		});
	};
});
var $ZodCheckMaxLength = /*@__PURE__*/ $constructor("$ZodCheckMaxLength", (inst, def) => {
	var _a;
	$ZodCheck.init(inst, def);
	(_a = inst._zod.def).when ?? (_a.when = _whenHasLength);
	inst._zod.check = (payload) => {
		const input = payload.value;
		const units = input.length;
		if ((typeof input === "string" && units > def.maximum ? codePointLength(input) : units) <= def.maximum) return;
		const origin = getLengthableOrigin(input);
		payload.issues.push({
			origin,
			code: "too_big",
			maximum: def.maximum,
			inclusive: true,
			input,
			inst,
			continue: !def.abort
		});
	};
});
var $ZodCheckMinLength = /*@__PURE__*/ $constructor("$ZodCheckMinLength", (inst, def) => {
	var _a;
	$ZodCheck.init(inst, def);
	(_a = inst._zod.def).when ?? (_a.when = _whenHasLength);
	inst._zod.check = (payload) => {
		const input = payload.value;
		const units = input.length;
		if ((typeof input === "string" && units >= def.minimum && units < def.minimum * 2 ? codePointLength(input) : units) >= def.minimum) return;
		const origin = getLengthableOrigin(input);
		payload.issues.push({
			origin,
			code: "too_small",
			minimum: def.minimum,
			inclusive: true,
			input,
			inst,
			continue: !def.abort
		});
	};
});
var $ZodCheckLengthEquals = /*@__PURE__*/ $constructor("$ZodCheckLengthEquals", (inst, def) => {
	var _a;
	$ZodCheck.init(inst, def);
	(_a = inst._zod.def).when ?? (_a.when = _whenHasLength);
	inst._zod.check = (payload) => {
		const input = payload.value;
		const units = input.length;
		const length = typeof input === "string" && units >= def.length && units <= def.length * 2 ? codePointLength(input) : units;
		if (length === def.length) return;
		const origin = getLengthableOrigin(input);
		const tooBig = length > def.length;
		payload.issues.push({
			origin,
			...tooBig ? {
				code: "too_big",
				maximum: def.length
			} : {
				code: "too_small",
				minimum: def.length
			},
			inclusive: true,
			exact: true,
			input: payload.value,
			inst,
			continue: !def.abort
		});
	};
});
var $ZodCheckStringFormat = /*@__PURE__*/ $constructor("$ZodCheckStringFormat", (inst, def) => {
	var _a, _b;
	$ZodCheck.init(inst, def);
	if (def.pattern) (_a = inst._zod).check ?? (_a.check = (payload) => {
		def.pattern.lastIndex = 0;
		if (def.pattern.test(payload.value)) return;
		payload.issues.push({
			origin: "string",
			code: "invalid_format",
			format: def.format,
			input: payload.value,
			...def.pattern ? { pattern: def.pattern.toString() } : {},
			inst,
			continue: !def.abort
		});
	});
	else (_b = inst._zod).check ?? (_b.check = () => {});
});
var $ZodCheckRegex = /*@__PURE__*/ $constructor("$ZodCheckRegex", (inst, def) => {
	$ZodCheckStringFormat.init(inst, def);
	inst._zod.check = (payload) => {
		def.pattern.lastIndex = 0;
		if (def.pattern.test(payload.value)) return;
		payload.issues.push({
			origin: "string",
			code: "invalid_format",
			format: "regex",
			input: payload.value,
			pattern: def.pattern.toString(),
			inst,
			continue: !def.abort
		});
	};
});
var $ZodCheckLowerCase = /*@__PURE__*/ $constructor("$ZodCheckLowerCase", (inst, def) => {
	def.pattern ?? (def.pattern = lowercase);
	$ZodCheckStringFormat.init(inst, def);
});
var $ZodCheckUpperCase = /*@__PURE__*/ $constructor("$ZodCheckUpperCase", (inst, def) => {
	def.pattern ?? (def.pattern = uppercase);
	$ZodCheckStringFormat.init(inst, def);
});
var $ZodCheckIncludes = /*@__PURE__*/ $constructor("$ZodCheckIncludes", (inst, def) => {
	$ZodCheck.init(inst, def);
	const escapedRegex = escapeRegex(def.includes);
	def.pattern = new RegExp(typeof def.position === "number" ? `^.{${def.position},}${escapedRegex}` : escapedRegex);
	inst._zod.check = (payload) => {
		if (payload.value.includes(def.includes, def.position)) return;
		payload.issues.push({
			origin: "string",
			code: "invalid_format",
			format: "includes",
			includes: def.includes,
			input: payload.value,
			inst,
			continue: !def.abort
		});
	};
});
var $ZodCheckStartsWith = /*@__PURE__*/ $constructor("$ZodCheckStartsWith", (inst, def) => {
	$ZodCheck.init(inst, def);
	const pattern = new RegExp(`^${escapeRegex(def.prefix)}.*`);
	def.pattern ?? (def.pattern = pattern);
	inst._zod.check = (payload) => {
		if (payload.value.startsWith(def.prefix)) return;
		payload.issues.push({
			origin: "string",
			code: "invalid_format",
			format: "starts_with",
			prefix: def.prefix,
			input: payload.value,
			inst,
			continue: !def.abort
		});
	};
});
var $ZodCheckEndsWith = /*@__PURE__*/ $constructor("$ZodCheckEndsWith", (inst, def) => {
	$ZodCheck.init(inst, def);
	const pattern = new RegExp(`.*${escapeRegex(def.suffix)}$`);
	def.pattern ?? (def.pattern = pattern);
	inst._zod.check = (payload) => {
		if (payload.value.endsWith(def.suffix)) return;
		payload.issues.push({
			origin: "string",
			code: "invalid_format",
			format: "ends_with",
			suffix: def.suffix,
			input: payload.value,
			inst,
			continue: !def.abort
		});
	};
});
var $ZodCheckOverwrite = /*@__PURE__*/ $constructor("$ZodCheckOverwrite", (inst, def) => {
	$ZodCheck.init(inst, def);
	inst._zod.check = (payload) => {
		payload.value = def.tx(payload.value);
	};
});
// ../../node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/core/doc.js
var Doc = class {
	constructor(args = [], closed = {}) {
		this.content = [];
		this.indent = 0;
		this.args = args;
		this.closed = closed;
	}
	indented(fn) {
		this.indent += 1;
		try {
			fn(this);
		} finally {
			this.indent -= 1;
		}
	}
	write(arg) {
		if (typeof arg === "function") {
			arg(this, { execution: "sync" });
			arg(this, { execution: "async" });
			return;
		}
		const lines = arg.split("\n").filter((x) => x);
		const minIndent = Math.min(...lines.map((x) => x.length - x.trimStart().length));
		const dedented = lines.map((x) => x.slice(minIndent)).map((x) => " ".repeat(this.indent * 2) + x);
		for (const line of dedented) this.content.push(line);
	}
	compile() {
		const F = Function;
		const content = this?.content ?? [``];
		return new F(...Object.keys(this.closed), `return function (${this.args.join(", ")}) {\n${content.join("\n")}\n};`)(...Object.values(this.closed));
	}
};
// ../../node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/core/versions.js
var version = {
	major: 4,
	minor: 6,
	patch: 7
};
// ../../node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/core/schemas.js
var $ZodType = /*@__PURE__*/ $constructor("$ZodType", (inst, def) => {
	var _a;
	inst ?? (inst = {});
	inst._zod.def = def;
	inst._zod.bag = inst._zod.bag || {};
	inst._zod.version = version;
	const defChecks = inst._zod.def.checks;
	const checks = inst._zod.traits.has("$ZodCheck") ? [inst, ...defChecks ?? []] : defChecks?.length ? [...defChecks] : [];
	for (const ch of checks) for (const fn of ch._zod.onattach) fn(inst);
	if (checks.length === 0) {
		(_a = inst._zod).deferred ?? (_a.deferred = []);
		inst._zod.deferred?.push(() => {
			inst._zod.run = inst._zod.parse;
		});
	} else {
		const runChecks = (payload, checks, ctx) => {
			if (payload.memo) return payload;
			let isAborted = aborted(payload);
			let asyncResult;
			for (const ch of checks) {
				if (ch._zod.def.when) {
					if (explicitlyAborted(payload)) continue;
					if (!ch._zod.def.when(payload)) continue;
				} else if (isAborted) continue;
				const currLen = payload.issues.length;
				const _ = ch._zod.check(payload);
				if (_ instanceof Promise && ctx?.async === false) throw new $ZodAsyncError();
				if (asyncResult || _ instanceof Promise) asyncResult = (asyncResult ?? Promise.resolve()).then(async () => {
					await _;
					if (payload.issues.length === currLen) return;
					attachSchema(payload.issues, currLen, inst);
					if (!isAborted) isAborted = aborted(payload, currLen);
				});
				else {
					if (payload.issues.length === currLen) continue;
					attachSchema(payload.issues, currLen, inst);
					if (!isAborted) isAborted = aborted(payload, currLen);
				}
			}
			if (asyncResult) return asyncResult.then(() => {
				return payload;
			});
			return payload;
		};
		const handleCanaryResult = (canary, payload, ctx) => {
			if (aborted(canary)) {
				canary.aborted = true;
				return canary;
			}
			const checkResult = runChecks(payload, checks, ctx);
			if (checkResult instanceof Promise) {
				if (ctx.async === false) throw new $ZodAsyncError();
				return checkResult.then((checkResult) => inst._zod.parse(checkResult, ctx));
			}
			return inst._zod.parse(checkResult, ctx);
		};
		inst._zod.run = (payload, ctx) => {
			if (ctx.skipChecks) return inst._zod.parse(payload, ctx);
			if (ctx.direction === "backward") {
				const canary = inst._zod.parse({
					value: payload.value,
					issues: []
				}, {
					...ctx,
					skipChecks: true
				});
				if (canary instanceof Promise) return canary.then((canary) => {
					return handleCanaryResult(canary, payload, ctx);
				});
				return handleCanaryResult(canary, payload, ctx);
			}
			const result = inst._zod.parse(payload, ctx);
			if (result instanceof Promise) {
				if (ctx.async === false) throw new $ZodAsyncError();
				return result.then((result) => runChecks(result, checks, ctx));
			}
			return runChecks(result, checks, ctx);
		};
	}
}, {
	get "~standard"() {
		return hide(this, "~standard", standardProps(this));
	},
	set "~standard"(value) {
		own(this, "~standard", value);
	}
});
/** The Standard Schema surface for `inst`. Shared so wrappers can extend it without forcing it. */
var toStandardResult = (r, ctx) => r.issues.length ? { issues: r.issues.map((iss) => finalizeIssue(iss, ctx, config())) } : { value: r.value };
async function validateAsync(inst, value) {
	const ctx = { async: true };
	return toStandardResult(await inst._zod.run({
		value,
		issues: []
	}, ctx), ctx);
}
function standardProps(inst) {
	return {
		validate: (value) => {
			const ctx = { async: false };
			try {
				const r = inst._zod.run({
					value,
					issues: []
				}, ctx);
				if (!(r instanceof Promise)) return toStandardResult(r, ctx);
			} catch (_) {}
			return validateAsync(inst, value);
		},
		vendor: "zod",
		version: 1
	};
}
var $ZodString = /*@__PURE__*/ $constructor("$ZodString", (inst, def) => {
	$ZodType.init(inst, def);
	inst._zod.pattern = def.pattern ?? anyString;
	inst._zod.parse = (payload, _) => {
		if (def.coerce) try {
			payload.value = String(payload.value);
		} catch (_) {}
		if (typeof payload.value === "string") return payload;
		payload.issues.push({
			expected: "string",
			code: "invalid_type",
			input: payload.value,
			inst
		});
		return payload;
	};
});
var $ZodStringFormat = /*@__PURE__*/ $constructor("$ZodStringFormat", (inst, def) => {
	$ZodCheckStringFormat.init(inst, def);
	$ZodString.init(inst, def);
});
var $ZodGUID = /*@__PURE__*/ $constructor("$ZodGUID", (inst, def) => {
	def.pattern ?? (def.pattern = guid);
	$ZodStringFormat.init(inst, def);
});
var $ZodUUID = /*@__PURE__*/ $constructor("$ZodUUID", (inst, def) => {
	if (def.version) {
		const v = {
			v1: 1,
			v2: 2,
			v3: 3,
			v4: 4,
			v5: 5,
			v6: 6,
			v7: 7,
			v8: 8
		}[def.version];
		if (v === void 0) throw new Error(`Invalid UUID version: "${def.version}"`);
		def.pattern ?? (def.pattern = uuid$2(v));
	} else def.pattern ?? (def.pattern = uuid$2());
	$ZodStringFormat.init(inst, def);
});
var $ZodEmail = /*@__PURE__*/ $constructor("$ZodEmail", (inst, def) => {
	def.pattern ?? (def.pattern = email);
	$ZodStringFormat.init(inst, def);
});
function canParseURL(input) {
	try {
		if (typeof URL !== "undefined" && typeof URL.canParse === "function") return URL.canParse(input);
		new URL(input);
		return true;
	} catch {
		return false;
	}
}
function validateURL(trimmed, def) {
	if (!("normalize" in def) && !("hostname" in def) && !("protocol" in def)) return canParseURL(trimmed) || 2;
	return parseURLObject(trimmed, def);
}
/** Parses a URL while preserving the non-normalizing HTTP guard. */
function parseURLObject(trimmed, def) {
	if (!def.normalize && def.protocol?.source === httpProtocol.source && !/^https?:\/\//i.test(trimmed)) return 1;
	try {
		if (typeof URL !== "undefined") {
			const URLStatic = URL;
			if (typeof URLStatic.parse === "function") return URLStatic.parse(trimmed) ?? 2;
		}
		return new URL(trimmed);
	} catch {
		return 2;
	}
}
var asciiTabOrNewline = /[\t\n\r]/g;
/** The URL parser deletes every ASCII tab, LF and CR from its input before it parses, so `new URL("https://exa\nmple.com")` reports on `example.com`. Applying the same deletion to the returned value closes the half of that divergence which can move the host; the parser's other rewrite, stripping C0 controls at the edges, cannot. */
function stripTabAndNewline(value) {
	return value.replace(asciiTabOrNewline, "");
}
function urlHostnameOk(url, hostname) {
	hostname.lastIndex = 0;
	return hostname.test(url.hostname);
}
function urlProtocolOk(url, protocol) {
	protocol.lastIndex = 0;
	return protocol.test(url.protocol.endsWith(":") ? url.protocol.slice(0, -1) : url.protocol);
}
var $ZodURL = /*@__PURE__*/ $constructor("$ZodURL", (inst, def) => {
	$ZodStringFormat.init(inst, def);
	inst._zod.check = (payload) => {
		try {
			const trimmed = payload.value.trim();
			const url = validateURL(trimmed, def);
			if (url === 1) {
				payload.issues.push({
					code: "invalid_format",
					format: "url",
					note: "Invalid URL format",
					input: payload.value,
					inst,
					continue: !def.abort
				});
				return;
			}
			if (url === 2) {
				payload.issues.push({
					code: "invalid_format",
					format: "url",
					input: payload.value,
					inst,
					continue: !def.abort
				});
				return;
			}
			if (url === true) {
				payload.value = stripTabAndNewline(trimmed);
				return;
			}
			if (def.hostname && !urlHostnameOk(url, def.hostname)) payload.issues.push({
				code: "invalid_format",
				format: "url",
				note: "Invalid hostname",
				pattern: def.hostname.source,
				input: payload.value,
				inst,
				continue: !def.abort
			});
			if (def.protocol && !urlProtocolOk(url, def.protocol)) payload.issues.push({
				code: "invalid_format",
				format: "url",
				note: "Invalid protocol",
				pattern: def.protocol.source,
				input: payload.value,
				inst,
				continue: !def.abort
			});
			payload.value = def.normalize ? url.href : stripTabAndNewline(trimmed);
			return;
		} catch (_) {
			payload.issues.push({
				code: "invalid_format",
				format: "url",
				input: payload.value,
				inst,
				continue: !def.abort
			});
		}
	};
});
var $ZodEmoji = /*@__PURE__*/ $constructor("$ZodEmoji", (inst, def) => {
	def.pattern ?? (def.pattern = emoji());
	$ZodStringFormat.init(inst, def);
});
var $ZodNanoID = /*@__PURE__*/ $constructor("$ZodNanoID", (inst, def) => {
	if (def.length !== void 0 && (!Number.isInteger(def.length) || def.length < 1)) throw new Error(`Invalid nanoid length: ${def.length}`);
	def.pattern ?? (def.pattern = def.length === void 0 ? nanoid : nanoidOfLength(def.length));
	$ZodStringFormat.init(inst, def);
});
/**
* @deprecated CUID v1 is deprecated by its authors due to information leakage
* (timestamps embedded in the id). Use {@link $ZodCUID2} instead.
* See https://github.com/paralleldrive/cuid.
*/
var $ZodCUID = /*@__PURE__*/ $constructor("$ZodCUID", (inst, def) => {
	def.pattern ?? (def.pattern = cuid);
	$ZodStringFormat.init(inst, def);
});
var $ZodCUID2 = /*@__PURE__*/ $constructor("$ZodCUID2", (inst, def) => {
	def.pattern ?? (def.pattern = cuid2);
	$ZodStringFormat.init(inst, def);
});
var $ZodULID = /*@__PURE__*/ $constructor("$ZodULID", (inst, def) => {
	def.pattern ?? (def.pattern = ulid);
	$ZodStringFormat.init(inst, def);
});
var $ZodXID = /*@__PURE__*/ $constructor("$ZodXID", (inst, def) => {
	def.pattern ?? (def.pattern = xid);
	$ZodStringFormat.init(inst, def);
});
var $ZodKSUID = /*@__PURE__*/ $constructor("$ZodKSUID", (inst, def) => {
	def.pattern ?? (def.pattern = ksuid);
	$ZodStringFormat.init(inst, def);
});
var $ZodISODateTime = /*@__PURE__*/ $constructor("$ZodISODateTime", (inst, def) => {
	def.pattern ?? (def.pattern = datetime$1(def));
	$ZodStringFormat.init(inst, def);
});
var $ZodISODate = /*@__PURE__*/ $constructor("$ZodISODate", (inst, def) => {
	def.pattern ?? (def.pattern = date$2);
	$ZodStringFormat.init(inst, def);
});
var $ZodISOTime = /*@__PURE__*/ $constructor("$ZodISOTime", (inst, def) => {
	def.pattern ?? (def.pattern = time$2(def));
	$ZodStringFormat.init(inst, def);
});
var $ZodISODuration = /*@__PURE__*/ $constructor("$ZodISODuration", (inst, def) => {
	def.pattern ?? (def.pattern = duration);
	$ZodStringFormat.init(inst, def);
});
var $ZodIPv4 = /*@__PURE__*/ $constructor("$ZodIPv4", (inst, def) => {
	def.pattern ?? (def.pattern = ipv4);
	$ZodStringFormat.init(inst, def);
});
/** An IPv6 address is written with hex digits, colons and dots, and nothing else. The guard is what makes the check below an IPv6 check: `new URL("http://[...]")` parses an authority, not an address, so `@` and `\` re-delimit it and `"::@1\\"` validates against the host `0.0.0.1`. The URL parser also deletes ASCII tab, LF and CR rather than failing, which is how `"::1\n"` validated as `::1`. */
var ipv6Alphabet = /^[0-9a-fA-F:.]+$/;
function isValidIPv6(value) {
	if (!ipv6Alphabet.test(value)) return false;
	return canParseURL(`http://[${value}]`);
}
var $ZodIPv6 = /*@__PURE__*/ $constructor("$ZodIPv6", (inst, def) => {
	def.pattern ?? (def.pattern = ipv6);
	$ZodStringFormat.init(inst, def);
	inst._zod.check = (payload) => {
		if (!isValidIPv6(payload.value)) payload.issues.push({
			code: "invalid_format",
			format: "ipv6",
			input: payload.value,
			inst,
			continue: !def.abort
		});
	};
});
var $ZodCIDRv4 = /*@__PURE__*/ $constructor("$ZodCIDRv4", (inst, def) => {
	def.pattern ?? (def.pattern = cidrv4);
	$ZodStringFormat.init(inst, def);
});
function isValidCIDRv6(value) {
	const parts = value.split("/");
	if (parts.length !== 2) return false;
	const [address, prefix] = parts;
	if (!prefix) return false;
	const prefixNum = Number(prefix);
	if (`${prefixNum}` !== prefix) return false;
	if (prefixNum < 0 || prefixNum > 128) return false;
	return isValidIPv6(address);
}
var $ZodCIDRv6 = /*@__PURE__*/ $constructor("$ZodCIDRv6", (inst, def) => {
	def.pattern ?? (def.pattern = cidrv6);
	$ZodStringFormat.init(inst, def);
	inst._zod.check = (payload) => {
		if (!isValidCIDRv6(payload.value)) payload.issues.push({
			code: "invalid_format",
			format: "cidrv6",
			input: payload.value,
			inst,
			continue: !def.abort
		});
	};
});
function isValidBase64(data) {
	if (data === "") return true;
	if (/\s/.test(data)) return false;
	if (data.length % 4 !== 0) return false;
	try {
		atob(data);
		return true;
	} catch {
		return false;
	}
}
var base64Charset = /^[0-9a-zA-Z+/]*={0,2}$/;
var $ZodBase64 = /*@__PURE__*/ $constructor("$ZodBase64", (inst, def) => {
	def.pattern ?? (def.pattern = base64Charset);
	$ZodStringFormat.init(inst, def);
	inst._zod.check = (payload) => {
		if (isValidBase64(payload.value)) return;
		payload.issues.push({
			code: "invalid_format",
			format: "base64",
			input: payload.value,
			inst,
			continue: !def.abort
		});
	};
});
var base64urlCharset = /^[A-Za-z0-9_-]*$/;
function isValidBase64URL(data) {
	if (!base64urlCharset.test(data)) return false;
	const base64 = data.replace(/[-_]/g, (c) => c === "-" ? "+" : "/");
	return isValidBase64(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
}
var $ZodBase64URL = /*@__PURE__*/ $constructor("$ZodBase64URL", (inst, def) => {
	def.pattern ?? (def.pattern = base64urlCharset);
	$ZodStringFormat.init(inst, def);
	inst._zod.check = (payload) => {
		if (isValidBase64URL(payload.value)) return;
		payload.issues.push({
			code: "invalid_format",
			format: "base64url",
			input: payload.value,
			inst,
			continue: !def.abort
		});
	};
});
var $ZodE164 = /*@__PURE__*/ $constructor("$ZodE164", (inst, def) => {
	def.pattern ?? (def.pattern = e164);
	$ZodStringFormat.init(inst, def);
});
function isValidJWT(token, algorithm = null) {
	try {
		const tokensParts = token.split(".");
		if (tokensParts.length !== 3) return false;
		const [header] = tokensParts;
		if (!header) return false;
		const parsedHeader = JSON.parse(atob(header));
		if ("typ" in parsedHeader && parsedHeader?.typ !== "JWT") return false;
		if (!parsedHeader.alg) return false;
		if (algorithm && (!("alg" in parsedHeader) || parsedHeader.alg !== algorithm)) return false;
		return true;
	} catch {
		return false;
	}
}
var $ZodJWT = /*@__PURE__*/ $constructor("$ZodJWT", (inst, def) => {
	$ZodStringFormat.init(inst, def);
	inst._zod.check = (payload) => {
		if (isValidJWT(payload.value, def.alg)) return;
		payload.issues.push({
			code: "invalid_format",
			format: "jwt",
			input: payload.value,
			inst,
			continue: !def.abort
		});
	};
});
var $ZodNumber = /*@__PURE__*/ $constructor("$ZodNumber", (inst, def) => {
	$ZodType.init(inst, def);
	inst._zod.pattern = number$1;
	inst._zod.parse = (payload, _ctx) => {
		if (def.coerce) try {
			payload.value = Number(payload.value);
		} catch (_) {}
		const input = payload.value;
		if (typeof input === "number" && !Number.isNaN(input) && Number.isFinite(input)) return payload;
		const received = typeof input === "number" ? Number.isNaN(input) ? "NaN" : !Number.isFinite(input) ? String(input) : void 0 : void 0;
		payload.issues.push({
			expected: "number",
			code: "invalid_type",
			input,
			inst,
			...received ? { received } : {}
		});
		return payload;
	};
});
var $ZodNumberFormat = /*@__PURE__*/ $constructor("$ZodNumberFormat", (inst, def) => {
	$ZodCheckNumberFormat.init(inst, def);
	$ZodNumber.init(inst, def);
});
var $ZodBoolean = /*@__PURE__*/ $constructor("$ZodBoolean", (inst, def) => {
	$ZodType.init(inst, def);
	inst._zod.pattern = boolean$1;
	inst._zod.parse = (payload, _ctx) => {
		if (def.coerce) try {
			payload.value = Boolean(payload.value);
		} catch (_) {}
		const input = payload.value;
		if (typeof input === "boolean") return payload;
		payload.issues.push({
			expected: "boolean",
			code: "invalid_type",
			input,
			inst
		});
		return payload;
	};
});
var $ZodUnknown = /*@__PURE__*/ $constructor("$ZodUnknown", (inst, def) => {
	$ZodType.init(inst, def);
	inst._zod.parse = (payload) => payload;
});
var $ZodNever = /*@__PURE__*/ $constructor("$ZodNever", (inst, def) => {
	$ZodType.init(inst, def);
	inst._zod.parse = (payload, _ctx) => {
		payload.issues.push({
			expected: "never",
			code: "invalid_type",
			input: payload.value,
			inst
		});
		return payload;
	};
});
function capSize(inst, size) {
	const caps = sizeCaps(inst._zod.def.checks);
	if (!caps.length) return;
	const cap = Math.min(...caps.map((c) => c[0]));
	const parse = inst._zod.parse;
	inst._zod.parse = (payload, ctx) => {
		const n = size(payload.value);
		if (n > cap && !ctx?.skipChecks && ctx?.direction !== "backward") {
			for (const [max, ch] of sizeCaps(inst._zod.def.checks)) if (n > max && ch._zod.def.when(payload)) {
				const start = payload.issues.length;
				ch._zod.check(payload);
				payload.issues[start].continue = false;
				attachSchema(payload.issues, start, inst);
				return payload;
			}
		}
		return parse(payload, ctx);
	};
}
var arraySize = (input) => Array.isArray(input) ? input.length : -1;
function handleArrayResult(result, final, index) {
	if (result.issues.length) final.issues.push(...prefixIssues(index, result.issues));
	final.value[index] = result.value;
}
var $ZodArray = /*@__PURE__*/ $constructor("$ZodArray", (inst, def) => {
	$ZodType.init(inst, def);
	const memo = globalConfig.memoizer;
	memo?.attach(inst);
	inst._zod.parse = (payload, ctx) => {
		const input = payload.value;
		if (!Array.isArray(input)) {
			payload.issues.push({
				expected: "array",
				code: "invalid_type",
				input,
				inst
			});
			return payload;
		}
		payload.value = memo ? memo.alloc(inst, payload, Array(input.length), ctx) : Array(input.length);
		const proms = [];
		const abortEarly = ctx?.abortEarly;
		for (let i = 0; i < input.length; i++) {
			const item = input[i];
			const result = def.element._zod.run({
				value: item,
				issues: []
			}, ctx);
			if (result instanceof Promise) proms.push(result.then((result) => handleArrayResult(result, payload, i)));
			else {
				handleArrayResult(result, payload, i);
				if (abortEarly && result.issues.length !== 0 && aborted(result)) break;
			}
		}
		if (proms.length) return Promise.all(proms).then(() => payload);
		return payload;
	};
	capSize(inst, arraySize);
});
function handlePropertyResult(result, final, key, input, optin, optout) {
	const isPresent = key in input;
	const isOptionalOut = optout === "optional";
	if (!isPresent && isOptionalOut && optin === "optional") return;
	if (result.issues.length) {
		if (optin !== void 0 && isOptionalOut && !isPresent) return;
		final.issues.push(...prefixIssues(key, result.issues));
	}
	if (!isPresent && optin === void 0) {
		if (!result.issues.length) final.issues.push({
			code: "invalid_type",
			expected: "nonoptional",
			input: void 0,
			path: [key]
		});
		return;
	}
	if (result.value === void 0) {
		if (isPresent || optin === "defaulted" && !isOptionalOut) final.value[key] = void 0;
	} else final.value[key] = result.value;
}
var NO_SYMBOL_KEYS = [];
function normalizeDef(def) {
	const keys = Object.keys(def.shape);
	const ownSymbols = Object.getOwnPropertySymbols(def.shape);
	const symbolKeys = ownSymbols.length ? ownSymbols : NO_SYMBOL_KEYS;
	const allKeys = symbolKeys.length ? [...keys, ...symbolKeys] : keys;
	for (const k of allKeys) if (!def.shape?.[k]?._zod?.traits?.has("$ZodType")) throw new Error(`Invalid element at key "${String(k)}": expected a Zod schema`);
	const okeys = optionalKeys(def.shape);
	return {
		...def,
		allKeys,
		symbolKeys,
		keySet: new Set(keys),
		numKeys: keys.length,
		optionalKeys: new Set(okeys)
	};
}
function handleCatchall(proms, input, payload, ctx, def, inst, abortEarly) {
	const unrecognized = [];
	const keySet = def.keySet;
	const _catchall = def.catchall._zod;
	const t = _catchall.def.type;
	const optin = _catchall.optin;
	const optout = _catchall.optout;
	let seen = 0;
	for (const key in input) {
		if (abortEarly && payload.issues.length !== seen) {
			if (aborted(payload, seen)) break;
			seen = payload.issues.length;
		}
		if (keySet.has(key)) continue;
		if (key === "__proto__") {
			if (t === "never") unrecognized.push(key);
			continue;
		}
		if (t === "never") {
			unrecognized.push(key);
			continue;
		}
		const r = _catchall.run({
			value: input[key],
			issues: []
		}, ctx);
		if (r instanceof Promise) proms.push(r.then((r) => handlePropertyResult(r, payload, key, input, optin, optout)));
		else handlePropertyResult(r, payload, key, input, optin, optout);
	}
	if (unrecognized.length) payload.issues.push({
		code: "unrecognized_keys",
		keys: unrecognized,
		input,
		inst,
		continue: true
	});
	if (!proms.length) return payload;
	return Promise.all(proms).then(() => {
		return payload;
	});
}
var $ZodObject = /*@__PURE__*/ $constructor("$ZodObject", (inst, def) => {
	$ZodType.init(inst, def);
	const desc = Object.getOwnPropertyDescriptor(def, "shape");
	const sh = desc?.get ? desc.get.raw : def.shape ?? {};
	if (sh) {
		const get = () => {
			const newSh = { ...sh };
			Object.defineProperty(def, "shape", { value: newSh });
			get.raw = newSh;
			return newSh;
		};
		get.raw = sh;
		Object.defineProperty(def, "shape", { get });
	}
	const _normalized = cached(() => normalizeDef(def));
	defineLazyInternal(inst, "propValues", (zod) => {
		const shape = zod.def.shape;
		const propValues = {};
		for (const key in shape) {
			const field = shape[key]._zod;
			if (field.values) {
				if (!Object.prototype.hasOwnProperty.call(propValues, key)) assignProp(propValues, key, /* @__PURE__ */ new Set());
				for (const v of field.values) propValues[key].add(v);
				if (field.optin !== void 0) propValues[key].add(void 0);
			}
		}
		return propValues;
	});
	const isObject$1 = isObject;
	const catchall = def.catchall;
	let value;
	const memo = globalConfig.memoizer;
	memo?.attach(inst);
	inst._zod.parse = (payload, ctx) => {
		value ?? (value = _normalized.value);
		const input = payload.value;
		if (!isObject$1(input)) {
			payload.issues.push({
				expected: "object",
				code: "invalid_type",
				input,
				inst
			});
			return payload;
		}
		payload.value = memo ? memo.alloc(inst, payload, {}, ctx) : {};
		const proms = [];
		const shape = value.shape;
		const abortEarly = ctx?.abortEarly;
		let seen = payload.issues.length;
		for (const key of value.allKeys) {
			if (abortEarly && payload.issues.length !== seen) {
				if (aborted(payload, seen)) break;
				seen = payload.issues.length;
			}
			if (key === "__proto__") continue;
			const el = shape[key];
			const optin = el._zod.optin;
			const optout = el._zod.optout;
			const r = el._zod.run({
				value: input[key],
				issues: []
			}, ctx);
			if (r instanceof Promise) proms.push(r.then((r) => handlePropertyResult(r, payload, key, input, optin, optout)));
			else handlePropertyResult(r, payload, key, input, optin, optout);
		}
		if (!catchall) return proms.length ? Promise.all(proms).then(() => payload) : payload;
		return handleCatchall(proms, input, payload, ctx, _normalized.value, inst, abortEarly === true);
	};
});
var $ZodObjectJIT = /*@__PURE__*/ $constructor("$ZodObjectJIT", (inst, def) => {
	$ZodObject.init(inst, def);
	const superParse = inst._zod.parse;
	const _normalized = cached(() => normalizeDef(def));
	const memo = globalConfig.memoizer;
	const generateFastpass = (shape) => {
		const normalized = _normalized.value;
		const syms = normalized.symbolKeys;
		const doc = new Doc(["payload", "ctx"], {
			shape,
			inst,
			memo,
			syms
		});
		const parseStr = (k) => `shape[${k}]._zod.run({ value: input[${k}], issues: [] }, ctx)`;
		const prefixStr = (id, k) => `
          let ${id}_ab = false;
          for (let i = 0; i < ${id}.issues.length; i++) {
            const iss = ${id}.issues[i];
            iss.path = iss.path ? [${k}, ...iss.path] : [${k}];
            payload.issues.push(iss);
            if (iss.continue !== true) ${id}_ab = true;
          }
          if (${id}_ab && ctx && ctx.abortEarly) {
            payload.value = newResult;
            return payload;
          }`;
		doc.write(`const input = payload.value;`);
		const ids = Object.create(null);
		let counter = 0;
		for (const key of normalized.allKeys) ids[key] = `key_${counter++}`;
		doc.write(memo ? `const newResult = memo.alloc(inst, payload, {}, ctx);` : `const newResult = {};`);
		for (const key of normalized.allKeys) {
			if (key === "__proto__") continue;
			const id = ids[key];
			const k = typeof key === "symbol" ? `syms[${syms.indexOf(key)}]` : esc(key);
			const isPresent = `${k} in input`;
			const schema = shape[key];
			const optin = schema?._zod?.optin;
			const isOptionalIn = optin !== void 0;
			const isOptionalOut = schema?._zod?.optout === "optional";
			doc.write(`const ${id} = ${parseStr(k)};`);
			if (isOptionalIn && isOptionalOut) {
				const assign = optin === "optional" ? `${id}_present` : `${id}.value !== undefined || ${id}_present`;
				doc.write(`
        const ${id}_present = ${isPresent};
        if (!${id}.issues.length || ${id}_present) {
          if (${id}.issues.length) {${prefixStr(id, k)}
          }

          if (${assign}) {
            newResult[${k}] = ${id}.value;
          }
        }

      `);
			} else if (!isOptionalIn) doc.write(`
        const ${id}_present = ${isPresent};
        if (${id}.issues.length) {${prefixStr(id, k)}
        }
        if (!${id}_present && !${id}.issues.length) {
          payload.issues.push({
            code: "invalid_type",
            expected: "nonoptional",
            input: undefined,
            path: [${k}]
          });
          if (ctx && ctx.abortEarly) {
            payload.value = newResult;
            return payload;
          }
        }

        if (${id}_present) {
          newResult[${k}] = ${id}.value;
        }

      `);
			else {
				doc.write(`
        if (${id}.issues.length) {${prefixStr(id, k)}
        }
      `);
				if (optin === "defaulted") doc.write(`newResult[${k}] = ${id}.value;`);
				else doc.write(`
        if (${id}.value !== undefined || ${isPresent}) {
          newResult[${k}] = ${id}.value;
        }
      `);
			}
		}
		doc.write(`payload.value = newResult;`);
		doc.write(`return payload;`);
		return doc.compile();
	};
	let fastpass;
	const isObject$2 = isObject;
	const jit = !globalConfig.jitless;
	const fastEnabled = jit && allowsEval.value;
	const catchall = def.catchall;
	let value;
	inst._zod.parse = (payload, ctx) => {
		value ?? (value = _normalized.value);
		const input = payload.value;
		if (!isObject$2(input)) {
			payload.issues.push({
				expected: "object",
				code: "invalid_type",
				input,
				inst
			});
			return payload;
		}
		if (jit && fastEnabled && ctx?.async === false && ctx.jitless !== true) {
			if (!fastpass) fastpass = generateFastpass(def.shape);
			payload = fastpass(payload, ctx);
			if (!catchall) return payload;
			return handleCatchall([], input, payload, ctx, value, inst, ctx?.abortEarly === true);
		}
		return superParse(payload, ctx);
	};
});
function handleUnionResults(results, final, inst, ctx) {
	for (const result of results) if (result.issues.length === 0) {
		final.value = result.value;
		return final;
	}
	const nonaborted = results.filter((r) => !aborted(r));
	if (nonaborted.length === 1) {
		final.value = nonaborted[0].value;
		return nonaborted[0];
	}
	final.issues.push({
		code: "invalid_union",
		input: final.value,
		inst,
		errors: results.map((result) => result.issues.map((iss) => finalizeIssue(iss, ctx, config())))
	});
	return final;
}
var $ZodUnion = /*@__PURE__*/ $constructor("$ZodUnion", (inst, def) => {
	$ZodType.init(inst, def);
	defineLazyInternal(inst, "optin", (zod) => zod.def.options.some((o) => o._zod.optin === "defaulted") ? "defaulted" : zod.def.options.some((o) => o._zod.optin !== void 0) ? "optional" : void 0);
	defineLazyInternal(inst, "optout", (zod) => zod.def.options.some((o) => o._zod.optout === "optional") ? "optional" : void 0);
	defineLazyInternal(inst, "values", (zod) => {
		if (zod.def.options.every((o) => o._zod.values)) return new Set(zod.def.options.flatMap((option) => Array.from(option._zod.values)));
	});
	defineLazyInternal(inst, "pattern", (zod) => {
		if (zod.def.options.every((o) => o._zod.pattern)) {
			const patterns = zod.def.options.map((o) => o._zod.pattern);
			return new RegExp(`^(${patterns.map((p) => cleanRegex(p.source)).join("|")})$`);
		}
	});
	const first = def.options.length === 1 ? def.options[0]._zod.run : null;
	inst._zod.parse = (payload, ctx) => {
		if (first) return first(payload, ctx);
		let async = false;
		const results = [];
		for (const option of def.options) {
			const result = option._zod.run({
				value: payload.value,
				issues: []
			}, ctx);
			if (result instanceof Promise) {
				results.push(result);
				async = true;
			} else {
				if (result.issues.length === 0) return result;
				results.push(result);
			}
		}
		if (!async) return handleUnionResults(results, payload, inst, ctx);
		return Promise.all(results).then((results) => {
			return handleUnionResults(results, payload, inst, ctx);
		});
	};
});
function discriminatorMap(def) {
	const map = /* @__PURE__ */ new Map();
	for (const option of def.options) {
		const values = option._zod.propValues?.[def.discriminator];
		if (!values || values.size === 0) throw new Error(`Invalid discriminated union option at index "${def.options.indexOf(option)}"`);
		for (const value of values) if (map.has(value)) {
			if (value !== void 0) throw new Error(`Duplicate discriminator value "${String(value)}"`);
			map.set(value, null);
		} else map.set(value, option);
	}
	return map;
}
var $ZodDiscriminatedUnion = /*@__PURE__*/ $constructor("$ZodDiscriminatedUnion", (inst, def) => {
	def.inclusive = false;
	$ZodUnion.init(inst, def);
	const _super = inst._zod.parse;
	defineLazyInternal(inst, "propValues", (zod) => {
		const propValues = {};
		let undefinedCount = 0;
		for (const option of zod.def.options) {
			const pv = option._zod.propValues;
			if (!pv || Object.keys(pv).length === 0) throw new Error(`Invalid discriminated union option at index "${zod.def.options.indexOf(option)}"`);
			if (pv[zod.def.discriminator]?.has(void 0)) undefinedCount++;
			for (const [k, v] of Object.entries(pv)) {
				if (!Object.prototype.hasOwnProperty.call(propValues, k)) assignProp(propValues, k, /* @__PURE__ */ new Set());
				for (const val of v) propValues[k].add(val);
			}
		}
		if (!zod.def.unionFallback && undefinedCount > 1) propValues[zod.def.discriminator]?.delete(void 0);
		return propValues;
	});
	def.options.forEach((option, i) => {
		const propShape = rawShape(option._zod.def);
		if (propShape && !Object.prototype.hasOwnProperty.call(propShape, def.discriminator)) throw new Error(`Invalid discriminated union option at index "${i}"`);
	});
	const disc = cached(() => discriminatorMap(def));
	inst._zod.parse = (payload, ctx) => {
		const input = payload.value;
		if (!isObject(input)) {
			payload.issues.push({
				code: "invalid_type",
				expected: "object",
				input,
				inst
			});
			return payload;
		}
		const value = input?.[def.discriminator];
		const opt = disc.value.get(value);
		if (opt && (value !== void 0 || ctx.direction !== "backward")) return opt._zod.run(payload, ctx);
		if (def.unionFallback || ctx.direction === "backward") return _super(payload, ctx);
		payload.issues.push({
			code: "invalid_union",
			errors: [],
			note: "No matching discriminator",
			discriminator: def.discriminator,
			options: Array.from(disc.value.keys()).filter((value) => disc.value.get(value) !== null),
			input,
			path: [def.discriminator],
			inst
		});
		return payload;
	};
});
var $ZodIntersection = /*@__PURE__*/ $constructor("$ZodIntersection", (inst, def) => {
	$ZodType.init(inst, def);
	inst._zod.parse = (payload, ctx) => {
		const input = payload.value;
		const left = def.left._zod.run({
			value: input,
			issues: []
		}, ctx);
		const right = def.right._zod.run({
			value: input,
			issues: []
		}, ctx);
		if (left instanceof Promise || right instanceof Promise) return Promise.all([left, right]).then(([left, right]) => {
			return handleIntersectionResults(payload, left, right);
		});
		return handleIntersectionResults(payload, left, right);
	};
});
function mergeValues(a, b) {
	if (a === b) return {
		valid: true,
		data: a
	};
	if (a instanceof Date && b instanceof Date && +a === +b) return {
		valid: true,
		data: a
	};
	if (isPlainObject(a) && isPlainObject(b)) {
		const bKeys = Object.keys(b);
		const sharedKeys = Object.keys(a).filter((key) => bKeys.indexOf(key) !== -1);
		const newObj = {
			...a,
			...b
		};
		if (Object.prototype.hasOwnProperty.call(newObj, "__proto__")) delete newObj.__proto__;
		for (const key of sharedKeys) {
			if (key === "__proto__") continue;
			const sharedValue = mergeValues(a[key], b[key]);
			if (!sharedValue.valid) return {
				valid: false,
				mergeErrorPath: [key, ...sharedValue.mergeErrorPath]
			};
			newObj[key] = sharedValue.data;
		}
		return {
			valid: true,
			data: newObj
		};
	}
	if (Array.isArray(a) && Array.isArray(b)) {
		if (a.length !== b.length) return {
			valid: false,
			mergeErrorPath: []
		};
		const newArray = [];
		for (let index = 0; index < a.length; index++) {
			const sharedValue = mergeValues(a[index], b[index]);
			if (!sharedValue.valid) return {
				valid: false,
				mergeErrorPath: [index, ...sharedValue.mergeErrorPath]
			};
			newArray.push(sharedValue.data);
		}
		return {
			valid: true,
			data: newArray
		};
	}
	return {
		valid: false,
		mergeErrorPath: []
	};
}
function handleIntersectionResults(result, left, right) {
	const unrecKeys = /* @__PURE__ */ new Map();
	let unrecIssue;
	const keyIssues = /* @__PURE__ */ new Map();
	const collect = (iss, side) => {
		let keys;
		if (iss.code === "unrecognized_keys" && !iss.path?.length) {
			unrecIssue ?? (unrecIssue = iss);
			keys = iss.keys;
		} else if (iss.code === "invalid_key" && iss.origin === "record" && iss.path?.length === 1) {
			const k = String(iss.path[0]);
			if (!keyIssues.has(k)) keyIssues.set(k, iss);
			keys = [k];
		} else return false;
		for (const k of keys) {
			if (!unrecKeys.has(k)) unrecKeys.set(k, {});
			unrecKeys.get(k)[side] = true;
		}
		return true;
	};
	for (const iss of left.issues) if (!collect(iss, "l")) result.issues.push(iss);
	for (const iss of right.issues) if (!collect(iss, "r")) result.issues.push(iss);
	const bothKeys = [...unrecKeys].filter(([, f]) => f.l && f.r).map(([k]) => k);
	if (bothKeys.length) {
		const aggregated = unrecIssue ? bothKeys.filter((k) => unrecIssue.keys.includes(k)) : [];
		if (aggregated.length) result.issues.push({
			...unrecIssue,
			keys: aggregated
		});
		for (const k of bothKeys) if (!aggregated.includes(k) && keyIssues.has(k)) result.issues.push(keyIssues.get(k));
	}
	const merged = mergeValues(left.value, right.value);
	if (!merged.valid) {
		if (aborted(result)) return result;
		throw new Error(`Unmergable intersection. Error path: ${JSON.stringify(merged.mergeErrorPath)}`);
	}
	result.value = merged.data;
	return result;
}
var $ZodRecord = /*@__PURE__*/ $constructor("$ZodRecord", (inst, def) => {
	$ZodType.init(inst, def);
	const memo = globalConfig.memoizer;
	memo?.attach(inst);
	inst._zod.parse = (payload, ctx) => {
		const input = payload.value;
		if (!isPlainObject(input)) {
			payload.issues.push({
				expected: "record",
				code: "invalid_type",
				input,
				inst
			});
			return payload;
		}
		const proms = [];
		const values = def.keyType._zod.values;
		if (values && !def.partial) {
			payload.value = memo ? memo.alloc(inst, payload, {}, ctx) : {};
			const recordKeys = /* @__PURE__ */ new Set();
			for (const key of values) if (typeof key === "string" || typeof key === "number" || typeof key === "symbol") {
				recordKeys.add(typeof key === "number" ? key.toString() : key);
				if (key === "__proto__") continue;
				const keyResult = def.keyType._zod.run({
					value: key,
					issues: []
				}, ctx);
				if (keyResult instanceof Promise) throw new Error("Async schemas not supported in object keys currently");
				if (keyResult.issues.length) {
					payload.issues.push({
						code: "invalid_key",
						origin: "record",
						issues: keyResult.issues.map((iss) => finalizeIssue(iss, ctx, config())),
						input: key,
						path: [key],
						inst
					});
					continue;
				}
				const outKey = keyResult.value;
				if (outKey === "__proto__") continue;
				const result = def.valueType._zod.run({
					value: input[key],
					issues: []
				}, ctx);
				if (result instanceof Promise) proms.push(result.then((result) => {
					if (result.issues.length) payload.issues.push(...prefixIssues(key, result.issues));
					payload.value[outKey] = result.value;
				}));
				else {
					if (result.issues.length) payload.issues.push(...prefixIssues(key, result.issues));
					payload.value[outKey] = result.value;
				}
			}
			let unrecognized;
			for (const key in input) if (!recordKeys.has(key)) {
				if (def.mode === "loose") {
					if (key === "__proto__") continue;
					payload.value[key] = input[key];
				} else {
					unrecognized = unrecognized ?? [];
					unrecognized.push(key);
				}
			}
			if (unrecognized && unrecognized.length > 0) payload.issues.push({
				code: "unrecognized_keys",
				input,
				inst,
				keys: unrecognized,
				continue: true
			});
		} else {
			payload.value = memo ? memo.alloc(inst, payload, {}, ctx) : {};
			let unrecognized;
			for (const key of Reflect.ownKeys(input)) {
				if (key === "__proto__") continue;
				if (!Object.prototype.propertyIsEnumerable.call(input, key)) continue;
				let keyResult = def.keyType._zod.run({
					value: key,
					issues: []
				}, ctx);
				if (keyResult instanceof Promise) throw new Error("Async schemas not supported in object keys currently");
				if (typeof key === "string" && number$1.test(key) && keyResult.issues.length) {
					const retryResult = def.keyType._zod.run({
						value: Number(key),
						issues: []
					}, ctx);
					if (retryResult instanceof Promise) throw new Error("Async schemas not supported in object keys currently");
					if (retryResult.issues.length === 0) keyResult = retryResult;
				}
				if (keyResult.issues.length) {
					if (def.mode === "loose") payload.value[key] = input[key];
					else if (values) {
						unrecognized = unrecognized ?? [];
						unrecognized.push(key);
					} else payload.issues.push({
						code: "invalid_key",
						origin: "record",
						issues: keyResult.issues.map((iss) => finalizeIssue(iss, ctx, config())),
						input: key,
						path: [key],
						inst
					});
					continue;
				}
				const outKey = keyResult.value;
				if (outKey === "__proto__") continue;
				const result = def.valueType._zod.run({
					value: input[key],
					issues: []
				}, ctx);
				if (result instanceof Promise) proms.push(result.then((result) => {
					if (result.issues.length) payload.issues.push(...prefixIssues(key, result.issues));
					payload.value[outKey] = result.value;
				}));
				else {
					if (result.issues.length) payload.issues.push(...prefixIssues(key, result.issues));
					payload.value[outKey] = result.value;
				}
			}
			if (unrecognized && unrecognized.length > 0) payload.issues.push({
				code: "unrecognized_keys",
				input,
				inst,
				keys: unrecognized,
				continue: true
			});
		}
		if (proms.length) return Promise.all(proms).then(() => payload);
		return payload;
	};
});
var $ZodEnum = /*@__PURE__*/ $constructor("$ZodEnum", (inst, def) => {
	$ZodType.init(inst, def);
	const values = getEnumValues(def.entries);
	const valuesSet = new Set(values);
	inst._zod.values = valuesSet;
	defineLazyInternal(inst, "pattern", (zod) => {
		const patternValues = getEnumValues(zod.def.entries).filter((k) => propertyKeyTypes.has(typeof k));
		return new RegExp(patternValues.length ? `^(${patternValues.map((o) => escapeRegex(o.toString())).join("|")})$` : "^[^\\s\\S]$");
	});
	inst._zod.parse = (payload, _ctx) => {
		const input = payload.value;
		if (valuesSet.has(input)) return payload;
		payload.issues.push({
			code: "invalid_value",
			values,
			input,
			inst
		});
		return payload;
	};
});
var $ZodLiteral = /*@__PURE__*/ $constructor("$ZodLiteral", (inst, def) => {
	$ZodType.init(inst, def);
	const values = new Set(def.values);
	inst._zod.values = values;
	defineLazyInternal(inst, "pattern", (zod) => {
		const vals = zod.def.values;
		return new RegExp(vals.length ? `^(${vals.map((o) => typeof o === "string" ? escapeRegex(o) : o ? escapeRegex(o.toString()) : String(o)).join("|")})$` : "^[^\\s\\S]$");
	});
	inst._zod.parse = (payload, _ctx) => {
		const input = payload.value;
		if (values.has(input)) return payload;
		payload.issues.push({
			code: "invalid_value",
			values: def.values,
			input,
			inst
		});
		return payload;
	};
});
var $ZodTransform = /*@__PURE__*/ $constructor("$ZodTransform", (inst, def) => {
	$ZodType.init(inst, def);
	inst._zod.optin = "optional";
	globalConfig.memoizer?.guard(inst);
	inst._zod.parse = (payload, ctx) => {
		if (ctx.direction === "backward") throw new $ZodEncodeError(inst.constructor.name);
		const _out = def.transform(payload.value, payload);
		if (ctx.async) return (_out instanceof Promise ? _out : Promise.resolve(_out)).then((output) => {
			payload.value = output;
			return payload;
		});
		if (_out instanceof Promise) throw new $ZodAsyncError();
		payload.value = _out;
		return payload;
	};
});
function handleOptionalResult(payload, result) {
	payload.value = result.issues.length ? void 0 : result.value;
	return payload;
}
var $ZodOptional = /*@__PURE__*/ $constructor("$ZodOptional", (inst, def) => {
	$ZodType.init(inst, def);
	defineLazyInternal(inst, "optin", (zod) => zod.def.innerType._zod.optin === "defaulted" ? "defaulted" : "optional");
	inst._zod.optout = "optional";
	defineLazyInternal(inst, "values", (zod) => {
		const values = zod.def.innerType._zod.values;
		return values ? /* @__PURE__ */ new Set([...values, void 0]) : void 0;
	});
	defineLazyInternal(inst, "pattern", (zod) => {
		const pattern = zod.def.innerType._zod.pattern;
		return pattern ? new RegExp(`^(${cleanRegex(pattern.source)})?$`) : void 0;
	});
	inst._zod.parse = (payload, ctx) => {
		if (payload.value === void 0) {
			if (def.innerType._zod.optin !== "defaulted") return payload;
			const result = def.innerType._zod.run({
				value: payload.value,
				issues: []
			}, ctx);
			if (result instanceof Promise) return result.then((result) => handleOptionalResult(payload, result));
			return handleOptionalResult(payload, result);
		}
		return def.innerType._zod.run(payload, ctx);
	};
});
var $ZodExactOptional = /*@__PURE__*/ $constructor("$ZodExactOptional", (inst, def) => {
	$ZodOptional.init(inst, def);
	defineLazyInternal(inst, "values", (zod) => zod.def.innerType._zod.values);
	defineLazyInternal(inst, "pattern", (zod) => zod.def.innerType._zod.pattern);
	inst._zod.parse = (payload, ctx) => {
		return def.innerType._zod.run(payload, ctx);
	};
});
var $ZodNullable = /*@__PURE__*/ $constructor("$ZodNullable", (inst, def) => {
	$ZodType.init(inst, def);
	defineLazyInternal(inst, "optin", (zod) => zod.def.innerType._zod.optin);
	defineLazyInternal(inst, "optout", (zod) => zod.def.innerType._zod.optout);
	defineLazyInternal(inst, "pattern", (zod) => {
		const pattern = zod.def.innerType._zod.pattern;
		return pattern ? new RegExp(`^(${cleanRegex(pattern.source)}|null)$`) : void 0;
	});
	defineLazyInternal(inst, "values", (zod) => {
		return zod.def.innerType._zod.values ? /* @__PURE__ */ new Set([...zod.def.innerType._zod.values, null]) : void 0;
	});
	inst._zod.parse = (payload, ctx) => {
		if (payload.value === null) return payload;
		return def.innerType._zod.run(payload, ctx);
	};
});
var $ZodDefault = /*@__PURE__*/ $constructor("$ZodDefault", (inst, def) => {
	$ZodType.init(inst, def);
	inst._zod.optin = "defaulted";
	defineLazyInternal(inst, "values", (zod) => zod.def.innerType._zod.values);
	inst._zod.parse = (payload, ctx) => {
		if (ctx.direction === "backward") return def.innerType._zod.run(payload, ctx);
		if (payload.value === void 0) {
			payload.value = def.defaultValue;
			/**
			* $ZodDefault returns the default value immediately in forward direction.
			* It doesn't pass the default value into the validator ("prefault"). There's no reason to pass the default value through validation. The validity of the default is enforced by TypeScript statically. Otherwise, it's the responsibility of the user to ensure the default is valid. In the case of pipes with divergent in/out types, you can specify the default on the `in` schema of your ZodPipe to set a "prefault" for the pipe.   */
			return payload;
		}
		const result = def.innerType._zod.run(payload, ctx);
		if (result instanceof Promise) return result.then((result) => handleDefaultResult(result, def));
		return handleDefaultResult(result, def);
	};
});
function handleDefaultResult(payload, def) {
	if (payload.value === void 0) payload.value = def.defaultValue;
	return payload;
}
var $ZodPrefault = /*@__PURE__*/ $constructor("$ZodPrefault", (inst, def) => {
	$ZodType.init(inst, def);
	inst._zod.optin = "defaulted";
	defineLazyInternal(inst, "values", (zod) => zod.def.innerType._zod.values);
	inst._zod.parse = (payload, ctx) => {
		if (ctx.direction === "backward") return def.innerType._zod.run(payload, ctx);
		if (payload.value === void 0) payload.value = def.defaultValue;
		return def.innerType._zod.run(payload, ctx);
	};
});
var $ZodNonOptional = /*@__PURE__*/ $constructor("$ZodNonOptional", (inst, def) => {
	$ZodType.init(inst, def);
	defineLazyInternal(inst, "values", (zod) => {
		const v = zod.def.innerType._zod.values;
		return v ? new Set([...v].filter((x) => x !== void 0)) : void 0;
	});
	inst._zod.parse = (payload, ctx) => {
		const result = def.innerType._zod.run(payload, ctx);
		if (result instanceof Promise) return result.then((result) => handleNonOptionalResult(result, inst));
		return handleNonOptionalResult(result, inst);
	};
});
function handleNonOptionalResult(payload, inst) {
	if (!payload.issues.length && payload.value === void 0) payload.issues.push({
		code: "invalid_type",
		expected: "nonoptional",
		input: payload.value,
		inst
	});
	return payload;
}
function handleCatchResult(payload, result, def, ctx) {
	if (!result.issues.length) {
		payload.value = result.value;
		if (result.memo) payload.memo = true;
		return payload;
	}
	payload.value = def.catchValue({
		...result,
		value: payload.value,
		error: { issues: result.issues.map((iss) => finalizeIssue(iss, ctx, config())) },
		input: payload.value
	});
	return payload;
}
var $ZodCatch = /*@__PURE__*/ $constructor("$ZodCatch", (inst, def) => {
	$ZodType.init(inst, def);
	defineLazyInternal(inst, "optin", (zod) => zod.def.innerType._zod.optin === "defaulted" ? "defaulted" : "optional");
	defineLazyInternal(inst, "optout", (zod) => zod.def.innerType._zod.optout);
	defineLazyInternal(inst, "values", (zod) => zod.def.innerType._zod.values);
	inst._zod.parse = (payload, ctx) => {
		if (ctx.direction === "backward") return def.innerType._zod.run(payload, ctx);
		const result = def.innerType._zod.run({
			value: payload.value,
			issues: []
		}, ctx);
		if (result instanceof Promise) return result.then((result) => handleCatchResult(payload, result, def, ctx));
		return handleCatchResult(payload, result, def, ctx);
	};
});
var $ZodPipe = /*@__PURE__*/ $constructor("$ZodPipe", (inst, def) => {
	$ZodType.init(inst, def);
	defineLazyInternal(inst, "values", (zod) => zod.def.in._zod.values);
	defineLazyInternal(inst, "optin", (zod) => zod.def.in._zod.optin);
	defineLazyInternal(inst, "optout", (zod) => zod.def.out._zod.optout);
	defineLazyInternal(inst, "propValues", (zod) => zod.def.in._zod.propValues);
	inst._zod.parse = (payload, ctx) => {
		if (ctx.direction === "backward") {
			const right = def.out._zod.run(payload, ctx);
			if (right instanceof Promise) return right.then((right) => handlePipeResult(right, def.in, ctx));
			return handlePipeResult(right, def.in, ctx);
		}
		const left = def.in._zod.run(payload, ctx);
		if (left instanceof Promise) return left.then((left) => handlePipeResult(left, def.out, ctx));
		return handlePipeResult(left, def.out, ctx);
	};
});
function handlePipeResult(left, next, ctx) {
	if (left.issues.some((iss) => iss.code !== "unrecognized_keys")) {
		left.aborted = true;
		return left;
	}
	return next._zod.run({
		value: left.value,
		issues: left.issues
	}, ctx);
}
var $ZodPreprocess = /*@__PURE__*/ $constructor("$ZodPreprocess", (inst, def) => {
	$ZodPipe.init(inst, def);
});
var $ZodReadonly = /*@__PURE__*/ $constructor("$ZodReadonly", (inst, def) => {
	$ZodType.init(inst, def);
	defineLazyInternal(inst, "propValues", (zod) => zod.def.innerType._zod.propValues);
	defineLazyInternal(inst, "values", (zod) => zod.def.innerType._zod.values);
	defineLazyInternal(inst, "optin", (zod) => zod.def.innerType?._zod?.optin);
	defineLazyInternal(inst, "optout", (zod) => zod.def.innerType?._zod?.optout);
	inst._zod.parse = (payload, ctx) => {
		if (ctx.direction === "backward") return def.innerType._zod.run(payload, ctx);
		const result = def.innerType._zod.run(payload, ctx);
		if (result instanceof Promise) return result.then(handleReadonlyResult);
		return handleReadonlyResult(result);
	};
});
function handleReadonlyResult(payload) {
	if (!payload.memo) payload.value = Object.freeze(payload.value);
	return payload;
}
var $ZodCustom = /*@__PURE__*/ $constructor("$ZodCustom", (inst, def) => {
	$ZodCheck.init(inst, def);
	$ZodType.init(inst, def);
	inst._zod.parse = (payload, _) => {
		return payload;
	};
	inst._zod.check = (payload) => {
		const input = payload.value;
		const r = def.fn(input);
		if (r instanceof Promise) return r.then((r) => handleRefineResult(r, payload, input, inst));
		handleRefineResult(r, payload, input, inst);
	};
});
function handleRefineResult(result, payload, input, inst) {
	if (!result) {
		const _iss = {
			code: "custom",
			input,
			inst,
			path: [...inst._zod.def.path ?? []],
			continue: !inst._zod.def.abort
		};
		if (inst._zod.def.params) _iss.params = inst._zod.def.params;
		payload.issues.push(issue(_iss));
	}
}
// ../../node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/core/memoizer.js
var $ZodCyclicError = class extends Error {
	constructor() {
		super(`Cannot parse a reference cycle that closes through a transform`);
		this.name = "ZodCyclicError";
	}
};
/** Keyed off the context object every schema in one parse call already shares. */
var STATE = "~memo";
var NO_ISSUES = [];
function isRef(value) {
	return value !== null && typeof value === "object";
}
function cloneIssues(issues) {
	return issues.map((iss) => iss.path ? {
		...iss,
		path: iss.path.slice()
	} : { ...iss });
}
var recursive = /*@__PURE__*/ new WeakMap();
/** What the walk established, in order of certainty: ordered so the strongest answer among children wins. */
var NONE = 0;
var ASSUMED = 1;
var PROVEN = 2;
/** Whether this schema's subtree contains a cycle, so one parse can re-enter it. */
function isRecursive(inst, stack, resolve) {
	const cached = recursive.get(inst);
	if (cached !== void 0) return cached ? PROVEN : NONE;
	if (stack.has(inst)) return PROVEN;
	stack.add(inst);
	let result = NONE;
	const check = (child) => {
		if (result !== PROVEN && child?._zod) {
			const answer = isRecursive(child, stack, resolve);
			if (answer > result) result = answer;
		}
	};
	const shape = (sh, spread) => {
		let answer = NONE;
		for (const key of Reflect.ownKeys(sh)) {
			const desc = Object.getOwnPropertyDescriptor(sh, key);
			if (spread && !desc.enumerable) continue;
			const child = desc.get ? ASSUMED : desc.value?._zod ? isRecursive(desc.value, stack, resolve) : NONE;
			if (child > answer) answer = child;
		}
		return answer;
	};
	const merge = (answer) => {
		if (answer > result) result = answer;
	};
	const def = inst._zod.def;
	switch (def.type) {
		case "object": {
			const raw = rawShape(def);
			merge(raw ? shape(raw, true) : ASSUMED);
			check(def.catchall);
			break;
		}
		case "array":
			check(def.element);
			break;
		case "tuple":
			for (const el of def.items) check(el);
			check(def.rest);
			break;
		case "record":
		case "map":
			check(def.keyType);
			check(def.valueType);
			break;
		case "set":
			check(def.valueType);
			break;
		case "union":
			for (const el of def.options) check(el);
			break;
		case "intersection":
			check(def.left);
			check(def.right);
			break;
		case "optional":
		case "nullable":
		case "default":
		case "prefault":
		case "catch":
		case "readonly":
		case "nonoptional":
		case "promise":
		case "success":
			check(def.innerType);
			break;
		case "pipe":
			check(def.in);
			check(def.out);
			break;
		case "function":
			check(def.input);
			check(def.output);
			break;
		case "lazy": {
			const inner = def._cachedInner ?? (resolve ? inst._zod.innerType : void 0);
			merge(inner ? isRecursive(inner, stack, false) : ASSUMED);
			break;
		}
		case "template_literal":
		case "string":
		case "number":
		case "int":
		case "boolean":
		case "bigint":
		case "symbol":
		case "undefined":
		case "null":
		case "void":
		case "never":
		case "any":
		case "unknown":
		case "date":
		case "nan":
		case "enum":
		case "literal":
		case "file":
		case "transform":
		case "custom": break;
		default: for (const key in def) {
			const desc = Object.getOwnPropertyDescriptor(def, key);
			if (!desc || desc.get) continue;
			const value = desc.value;
			if (!value || typeof value !== "object") continue;
			if (value._zod) check(value);
			else if (Array.isArray(value)) for (const el of value) check(el);
		}
	}
	stack.delete(inst);
	return settle(inst, result);
}
/** An assumed answer must not outlive the resolution that settles it, so only a certain one is cached. */
function settle(inst, answer) {
	if (answer !== ASSUMED) recursive.set(inst, answer === PROVEN);
	return answer;
}
function bucketFor(state, inst) {
	let bucket = state.buckets.get(inst);
	if (!bucket) {
		bucket = /* @__PURE__ */ new WeakMap();
		state.buckets.set(inst, bucket);
	}
	return bucket;
}
var handoff;
var open = [];
var memo = {
	alloc(_inst, payload, empty) {
		const bucket = handoff;
		if (!bucket) return empty;
		handoff = void 0;
		const entry = {
			value: empty,
			issues: null
		};
		bucket.set(payload.value, entry);
		open.push(entry);
		return empty;
	},
	guard(inst) {
		var _a;
		(_a = inst._zod).deferred ?? (_a.deferred = []);
		inst._zod.deferred.push(() => {
			const base = inst._zod.parse;
			const wrapped = (payload, ctx) => {
				if (ctx.direction !== "backward" && isBackEdge(ctx, payload.value)) throw new $ZodCyclicError();
				return base(payload, ctx);
			};
			inst._zod.parse = wrapped;
			if (inst._zod.run === base) inst._zod.run = wrapped;
		});
	},
	attach(inst) {
		var _a;
		let isRecursiveInst;
		let rechecked = false;
		let lastCtx;
		let lastBucket;
		(_a = inst._zod).deferred ?? (_a.deferred = []);
		inst._zod.deferred.push(() => {
			const base = inst._zod.parse;
			const wrapped = (payload, ctx) => {
				if (isRecursiveInst === void 0) {
					const walked = isRecursive(inst, /* @__PURE__ */ new Set(), false);
					if (walked === NONE) {
						inst._zod.parse = base;
						if (inst._zod.run === wrapped) inst._zod.run = base;
						return base(payload, ctx);
					}
					if (walked === PROVEN || rechecked) isRecursiveInst = true;
					else rechecked = true;
				}
				const input = payload.value;
				if (!isRef(input)) return base(payload, ctx);
				let state = ctx[STATE];
				if (!state) {
					state = {
						buckets: /* @__PURE__ */ new WeakMap(),
						backEdges: void 0
					};
					ctx[STATE] = state;
				}
				let bucket;
				if (lastCtx === ctx) bucket = lastBucket;
				else {
					bucket = bucketFor(state, inst);
					lastCtx = ctx;
					lastBucket = bucket;
				}
				const hit = bucket.get(input);
				if (hit) {
					payload.value = hit.value;
					if (hit.issues) {
						if (hit.issues.length) payload.issues.push(...cloneIssues(hit.issues));
					} else {
						payload.memo = true;
						state.backEdges ?? (state.backEdges = /* @__PURE__ */ new WeakSet());
						state.backEdges.add(hit.value);
					}
					return payload;
				}
				handoff = bucket;
				const depth = open.length;
				const result = base(payload, ctx);
				handoff = void 0;
				const entry = open.length > depth ? open.pop() : void 0;
				if (result instanceof Promise) return result.then((r) => {
					if (entry) entry.issues = r.issues.length ? cloneIssues(r.issues) : NO_ISSUES;
					return r;
				});
				if (entry) entry.issues = result.issues.length ? cloneIssues(result.issues) : NO_ISSUES;
				return result;
			};
			inst._zod.parse = wrapped;
			if (inst._zod.run === base) inst._zod.run = wrapped;
		});
	}
};
/** The memoizer that gives containers cycle support. `zod` installs it by default; `zod/mini` opts in with `config({ memoizer: memoizer() })`. */
function memoizer() {
	return memo;
}
/** Whether this value is a node a back-edge resolved to before it finished. */
function isBackEdge(ctx, value) {
	const backEdges = ctx[STATE]?.backEdges;
	return backEdges !== void 0 && isRef(value) && backEdges.has(value);
}
// ../../node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/locales/en.js
var error = () => {
	const Sizable = {
		string: {
			unit: "characters",
			verb: "to have"
		},
		file: {
			unit: "bytes",
			verb: "to have"
		},
		array: {
			unit: "items",
			verb: "to have"
		},
		set: {
			unit: "items",
			verb: "to have"
		},
		map: {
			unit: "entries",
			verb: "to have"
		}
	};
	function getSizing(origin) {
		return Sizable[origin] ?? null;
	}
	const FormatDictionary = {
		regex: "input",
		email: "email address",
		url: "URL",
		emoji: "emoji",
		uuid: "UUID",
		uuidv4: "UUIDv4",
		uuidv6: "UUIDv6",
		nanoid: "nanoid",
		guid: "GUID",
		cuid: "cuid",
		cuid2: "cuid2",
		ulid: "ULID",
		xid: "XID",
		ksuid: "KSUID",
		datetime: "ISO datetime",
		date: "ISO date",
		time: "ISO time",
		duration: "ISO duration",
		ipv4: "IPv4 address",
		ipv6: "IPv6 address",
		mac: "MAC address",
		cidrv4: "IPv4 range",
		cidrv6: "IPv6 range",
		base64: "base64-encoded string",
		base64url: "base64url-encoded string",
		json_string: "JSON string",
		e164: "E.164 number",
		currency_code: "currency code",
		credit_card: "credit card number",
		iban: "IBAN",
		jwt: "JWT",
		template_literal: "input"
	};
	const TypeDictionary = { nan: "NaN" };
	function getTypeName(type, input) {
		if (type === "number" && typeof input === "number" && !Number.isFinite(input)) return String(input);
		return TypeDictionary[type] ?? type;
	}
	return (issue) => {
		switch (issue.code) {
			case "invalid_type": return `Invalid input: expected ${getTypeName(issue.expected)}, received ${getTypeName(parsedType(issue.input), issue.input)}`;
			case "invalid_value":
				if (issue.values.length === 1) return `Invalid input: expected ${stringifyPrimitive(issue.values[0])}`;
				return `Invalid option: expected one of ${joinValues(issue.values, "|")}`;
			case "too_big": {
				const adj = issue.exact ? "exactly " : issue.inclusive ? "<=" : "<";
				const sizing = getSizing(issue.origin);
				if (sizing) return `Too big: expected ${issue.origin ?? "value"} to have ${adj}${issue.maximum.toString()} ${sizing.unit ?? "elements"}`;
				return `Too big: expected ${issue.origin ?? "value"} to be ${adj}${issue.maximum.toString()}`;
			}
			case "too_small": {
				const adj = issue.exact ? "exactly " : issue.inclusive ? ">=" : ">";
				const sizing = getSizing(issue.origin);
				if (sizing) return `Too small: expected ${issue.origin} to have ${adj}${issue.minimum.toString()} ${sizing.unit}`;
				return `Too small: expected ${issue.origin} to be ${adj}${issue.minimum.toString()}`;
			}
			case "invalid_format": {
				const _issue = issue;
				if (_issue.format === "starts_with") return `Invalid string: must start with "${_issue.prefix}"`;
				if (_issue.format === "ends_with") return `Invalid string: must end with "${_issue.suffix}"`;
				if (_issue.format === "includes") return `Invalid string: must include "${_issue.includes}"`;
				if (_issue.format === "regex") return `Invalid string: must match pattern ${_issue.pattern}`;
				return `Invalid ${FormatDictionary[_issue.format] ?? issue.format}`;
			}
			case "not_multiple_of": return `Invalid number: must be a multiple of ${issue.divisor}`;
			case "unrecognized_keys": return `Unrecognized key${issue.keys.length > 1 ? "s" : ""}: ${joinValues(issue.keys, ", ")}`;
			case "invalid_key": return `Invalid key in ${issue.origin}`;
			case "invalid_union":
				if (issue.options && Array.isArray(issue.options) && issue.options.length > 0) return `Invalid discriminator value. Expected ${issue.options.map((o) => `'${o}'`).join(" | ")}`;
				if (issue.inclusive === false) return "Invalid input: more than one option matched";
				return "Invalid input";
			case "invalid_element": return `Invalid value in ${issue.origin}`;
			default: return `Invalid input`;
		}
	};
};
function en_default() {
	return { localeError: error() };
}
// ../../node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/core/registries.js
var _a;
var $ZodRegistry = class {
	constructor() {
		this._map = /* @__PURE__ */ new WeakMap();
		this._idmap = /* @__PURE__ */ new Map();
	}
	add(schema, ..._meta) {
		const meta = _meta[0];
		this._map.set(schema, meta);
		if (meta && typeof meta === "object" && "id" in meta) this._idmap.set(meta.id, schema);
		return this;
	}
	clear() {
		this._map = /* @__PURE__ */ new WeakMap();
		this._idmap = /* @__PURE__ */ new Map();
		return this;
	}
	remove(schema) {
		const meta = this._map.get(schema);
		if (meta && typeof meta === "object" && "id" in meta) this._idmap.delete(meta.id);
		this._map.delete(schema);
		return this;
	}
	get(schema) {
		const p = schema._zod.parent;
		if (p) {
			const pm = { ...this.get(p) ?? {} };
			delete pm.id;
			const f = {
				...pm,
				...this._map.get(schema)
			};
			return Object.keys(f).length ? f : void 0;
		}
		return this._map.get(schema);
	}
	has(schema) {
		return this._map.has(schema);
	}
};
function registry() {
	return new $ZodRegistry();
}
(_a = globalThis).__zod_globalRegistry ?? (_a.__zod_globalRegistry = registry());
var globalRegistry = globalThis.__zod_globalRegistry;
// ../../node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/core/api.js
function snapshotChecks(def) {
	if (def.checks) def.checks = [...def.checks];
	return def;
}
// @__NO_SIDE_EFFECTS__
function _string(Class, params) {
	return new Class(snapshotChecks({
		type: "string",
		...normalizeParams(params)
	}));
}
// @__NO_SIDE_EFFECTS__
function _email(Class, params) {
	return new Class({
		type: "string",
		format: "email",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _guid(Class, params) {
	return new Class({
		type: "string",
		format: "guid",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _uuid(Class, params) {
	return new Class({
		type: "string",
		format: "uuid",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _uuidv4(Class, params) {
	return new Class({
		type: "string",
		format: "uuid",
		check: "string_format",
		abort: false,
		version: "v4",
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _uuidv6(Class, params) {
	return new Class({
		type: "string",
		format: "uuid",
		check: "string_format",
		abort: false,
		version: "v6",
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _uuidv7(Class, params) {
	return new Class({
		type: "string",
		format: "uuid",
		check: "string_format",
		abort: false,
		version: "v7",
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _url(Class, params) {
	return new Class({
		type: "string",
		format: "url",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _emoji(Class, params) {
	return new Class({
		type: "string",
		format: "emoji",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _nanoid(Class, params) {
	return new Class({
		type: "string",
		format: "nanoid",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
/**
* @deprecated CUID v1 is deprecated by its authors due to information leakage
* (timestamps embedded in the id). Use {@link _cuid2} instead.
* See https://github.com/paralleldrive/cuid.
*/
// @__NO_SIDE_EFFECTS__
function _cuid(Class, params) {
	return new Class({
		type: "string",
		format: "cuid",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _cuid2(Class, params) {
	return new Class({
		type: "string",
		format: "cuid2",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _ulid(Class, params) {
	return new Class({
		type: "string",
		format: "ulid",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _xid(Class, params) {
	return new Class({
		type: "string",
		format: "xid",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _ksuid(Class, params) {
	return new Class({
		type: "string",
		format: "ksuid",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _ipv4(Class, params) {
	return new Class({
		type: "string",
		format: "ipv4",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _ipv6(Class, params) {
	return new Class({
		type: "string",
		format: "ipv6",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _cidrv4(Class, params) {
	return new Class({
		type: "string",
		format: "cidrv4",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _cidrv6(Class, params) {
	return new Class({
		type: "string",
		format: "cidrv6",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _base64(Class, params) {
	return new Class({
		type: "string",
		format: "base64",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _base64url(Class, params) {
	return new Class({
		type: "string",
		format: "base64url",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _e164(Class, params) {
	return new Class({
		type: "string",
		format: "e164",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _jwt(Class, params) {
	return new Class({
		type: "string",
		format: "jwt",
		check: "string_format",
		abort: false,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _isoDateTime(Class, params) {
	return new Class({
		type: "string",
		format: "datetime",
		check: "string_format",
		offset: false,
		local: false,
		precision: null,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _isoDate(Class, params) {
	return new Class({
		type: "string",
		format: "date",
		check: "string_format",
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _isoTime(Class, params) {
	return new Class({
		type: "string",
		format: "time",
		check: "string_format",
		precision: null,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _isoDuration(Class, params) {
	return new Class({
		type: "string",
		format: "duration",
		check: "string_format",
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _number(Class, params) {
	return new Class(snapshotChecks({
		type: "number",
		checks: [],
		...normalizeParams(params)
	}));
}
// @__NO_SIDE_EFFECTS__
function _int(Class, params) {
	return new Class({
		type: "number",
		check: "number_format",
		abort: false,
		format: "safeint",
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _boolean(Class, params) {
	return new Class({
		type: "boolean",
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _unknown(Class) {
	return new Class({ type: "unknown" });
}
// @__NO_SIDE_EFFECTS__
function _never(Class, params) {
	return new Class({
		type: "never",
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _lt(value, params) {
	return new $ZodCheckLessThan({
		check: "less_than",
		...normalizeParams(params),
		value,
		inclusive: false
	});
}
// @__NO_SIDE_EFFECTS__
function _lte(value, params) {
	return new $ZodCheckLessThan({
		check: "less_than",
		...normalizeParams(params),
		value,
		inclusive: true
	});
}
// @__NO_SIDE_EFFECTS__
function _gt(value, params) {
	return new $ZodCheckGreaterThan({
		check: "greater_than",
		...normalizeParams(params),
		value,
		inclusive: false
	});
}
// @__NO_SIDE_EFFECTS__
function _gte(value, params) {
	return new $ZodCheckGreaterThan({
		check: "greater_than",
		...normalizeParams(params),
		value,
		inclusive: true
	});
}
// @__NO_SIDE_EFFECTS__
function _multipleOf(value, params) {
	return new $ZodCheckMultipleOf({
		check: "multiple_of",
		...normalizeParams(params),
		value
	});
}
// @__NO_SIDE_EFFECTS__
function _maxLength(maximum, params) {
	return new $ZodCheckMaxLength({
		check: "max_length",
		...normalizeParams(params),
		maximum
	});
}
// @__NO_SIDE_EFFECTS__
function _minLength(minimum, params) {
	return new $ZodCheckMinLength({
		check: "min_length",
		...normalizeParams(params),
		minimum
	});
}
// @__NO_SIDE_EFFECTS__
function _length(length, params) {
	return new $ZodCheckLengthEquals({
		check: "length_equals",
		...normalizeParams(params),
		length
	});
}
// @__NO_SIDE_EFFECTS__
function _regex(pattern, params) {
	return new $ZodCheckRegex({
		check: "string_format",
		format: "regex",
		...normalizeParams(params),
		pattern
	});
}
// @__NO_SIDE_EFFECTS__
function _lowercase(params) {
	return new $ZodCheckLowerCase({
		check: "string_format",
		format: "lowercase",
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _uppercase(params) {
	return new $ZodCheckUpperCase({
		check: "string_format",
		format: "uppercase",
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _includes(includes, params) {
	return new $ZodCheckIncludes({
		check: "string_format",
		format: "includes",
		...normalizeParams(params),
		includes
	});
}
// @__NO_SIDE_EFFECTS__
function _startsWith(prefix, params) {
	return new $ZodCheckStartsWith({
		check: "string_format",
		format: "starts_with",
		...normalizeParams(params),
		prefix
	});
}
// @__NO_SIDE_EFFECTS__
function _endsWith(suffix, params) {
	return new $ZodCheckEndsWith({
		check: "string_format",
		format: "ends_with",
		...normalizeParams(params),
		suffix
	});
}
// @__NO_SIDE_EFFECTS__
function _overwrite(tx) {
	return new $ZodCheckOverwrite({
		check: "overwrite",
		tx
	});
}
// @__NO_SIDE_EFFECTS__
function _normalize(form) {
	return /* @__PURE__ */ _overwrite((input) => input.normalize(form));
}
// @__NO_SIDE_EFFECTS__
function _trim() {
	return /* @__PURE__ */ _overwrite((input) => input.trim());
}
// @__NO_SIDE_EFFECTS__
function _toLowerCase() {
	return /* @__PURE__ */ _overwrite((input) => input.toLowerCase());
}
// @__NO_SIDE_EFFECTS__
function _toUpperCase() {
	return /* @__PURE__ */ _overwrite((input) => input.toUpperCase());
}
// @__NO_SIDE_EFFECTS__
function _slugify() {
	return /* @__PURE__ */ _overwrite((input) => slugify(input));
}
// @__NO_SIDE_EFFECTS__
function _array(Class, element, params) {
	return new Class({
		type: "array",
		element,
		...normalizeParams(params)
	});
}
// @__NO_SIDE_EFFECTS__
function _refine(Class, fn, _params) {
	return new Class({
		type: "custom",
		check: "custom",
		fn,
		...normalizeParams(_params)
	});
}
// @__NO_SIDE_EFFECTS__
function _superRefine(fn, params) {
	const ch = /* @__PURE__ */ _check((payload) => {
		payload.addIssue = (issue$2) => {
			if (typeof issue$2 === "string") payload.issues.push(issue(issue$2, payload.value, ch._zod.def));
			else {
				const _issue = issue$2;
				if (_issue.fatal) _issue.continue = false;
				_issue.code ?? (_issue.code = "custom");
				if (!("input" in _issue)) _issue.input = payload.value;
				_issue.inst ?? (_issue.inst = ch);
				_issue.continue ?? (_issue.continue = !ch._zod.def.abort);
				payload.issues.push(issue(_issue));
			}
		};
		return fn(payload.value, payload);
	}, params);
	return ch;
}
// @__NO_SIDE_EFFECTS__
function _check(fn, params) {
	const ch = new $ZodCheck({
		check: "custom",
		...normalizeParams(params)
	});
	ch._zod.check = fn;
	return ch;
}
// ../../node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/core/to-json-schema.js
function assignProps(target, ...sources) {
	for (const source of sources) for (const key of Reflect.ownKeys(source)) if (Object.prototype.propertyIsEnumerable.call(source, key)) assignProp(target, key, source[key]);
	return target;
}
function initializeContext(params) {
	let target = params?.target ?? "draft-2020-12";
	if (target === "draft-4") target = "draft-04";
	if (target === "draft-7") target = "draft-07";
	return {
		processors: params.processors ?? {},
		metadataRegistry: params?.metadata ?? globalRegistry,
		target,
		unrepresentable: params?.unrepresentable ?? "throw",
		override: params?.override ?? (() => {}),
		io: params?.io ?? "output",
		counter: 0,
		seen: /* @__PURE__ */ new Map(),
		sharedDefsExtractedFor: void 0,
		sharedEmitDoneFor: void 0,
		cycles: params?.cycles ?? "ref",
		reused: params?.reused ?? "inline",
		intersections: [],
		deferred: [],
		external: params?.external ?? void 0
	};
}
/**
* Applies the `unrepresentable` setting at a site that has no JSON Schema equivalent. Throws
* `message` unless the setting (or the handler's return value) says otherwise. Returns `true` if a
* custom JSON Schema was written into `json`, in which case the caller must not write its own.
*/
function handleUnrepresentable(schema, ctx, json, params, message) {
	const result = typeof ctx.unrepresentable === "function" ? ctx.unrepresentable({
		zodSchema: schema,
		path: params.path,
		message
	}) : ctx.unrepresentable;
	if (result === "any") return false;
	if (result === void 0 || result === "throw") throw new Error(message);
	Object.assign(json, result);
	return true;
}
function processSchema(schema, ctx, _params = {
	path: [],
	schemaPath: []
}) {
	var _a;
	const def = schema._zod.def;
	const seen = ctx.seen.get(schema);
	if (seen) {
		seen.count++;
		if (_params.schemaPath.includes(schema)) seen.cycle = _params.path;
		return seen.schema;
	}
	const result = {
		schema: {},
		count: 1,
		cycle: void 0,
		path: _params.path
	};
	ctx.seen.set(schema, result);
	ctx.sharedDefsExtractedFor = void 0;
	ctx.sharedEmitDoneFor = void 0;
	const overrideSchema = schema._zod.toJSONSchema?.();
	if (overrideSchema) result.schema = overrideSchema;
	else {
		const params = {
			..._params,
			schemaPath: [..._params.schemaPath, schema],
			path: _params.path
		};
		if (schema._zod.processJSONSchema) schema._zod.processJSONSchema(ctx, result.schema, params);
		else {
			const _json = result.schema;
			const processor = ctx.processors[def.type];
			if (!processor) throw new Error(`[toJSONSchema]: Non-representable type encountered: ${def.type}`);
			processor(schema, ctx, _json, params);
		}
		const parent = schema._zod.parent;
		if (parent) {
			if (!result.ref) result.ref = parent;
			processSchema(parent, ctx, params);
			ctx.seen.get(parent).isParent = true;
		}
	}
	const meta = ctx.metadataRegistry.get(schema);
	if (meta) assignProps(result.schema, meta);
	if (ctx.io === "input" && isTransforming(schema)) {
		delete result.schema.examples;
		delete result.schema.default;
	}
	if (ctx.io === "input" && "_prefault" in result.schema) (_a = result.schema).default ?? (_a.default = result.schema._prefault);
	delete result.schema._prefault;
	return ctx.seen.get(schema).schema;
}
function encodeJSONPointerSegment(segment) {
	return segment.replace(/~/g, "~0").replace(/\//g, "~1");
}
function extractDefs(ctx, schema) {
	const root = ctx.seen.get(schema);
	if (!root) throw new Error("Unprocessed schema. This is a bug in Zod.");
	if (ctx.external && ctx.sharedDefsExtractedFor === ctx.external) return;
	const idToSchema = /* @__PURE__ */ new Map();
	for (const entry of ctx.seen.entries()) {
		const id = ctx.metadataRegistry.get(entry[0])?.id;
		if (id) {
			const existing = idToSchema.get(id);
			if (existing && existing !== entry[0]) throw new Error(`Duplicate schema id "${id}" detected during JSON Schema conversion. Two different schemas cannot share the same id when converted together.`);
			idToSchema.set(id, entry[0]);
		}
	}
	const makeURI = (entry) => {
		const defsSegment = ctx.target === "draft-2020-12" ? "$defs" : "definitions";
		if (ctx.external) {
			const externalId = ctx.external.registry.get(entry[0])?.id;
			const uriGenerator = ctx.external.uri ?? ((id) => id);
			if (externalId) return { ref: uriGenerator(externalId) };
			const id = entry[1].defId ?? entry[1].schema.id ?? `schema${ctx.counter++}`;
			entry[1].defId = id;
			return {
				defId: id,
				ref: `${uriGenerator("__shared")}#/${defsSegment}/${encodeJSONPointerSegment(id)}`
			};
		}
		const uriPrefix = `#`;
		const defUriPrefix = `${uriPrefix}/${defsSegment}/`;
		if (entry[1] === root && !entry[1].schema.id) return { ref: uriPrefix };
		const defId = entry[1].schema.id ?? `__schema${ctx.counter++}`;
		return {
			defId,
			ref: defUriPrefix + encodeJSONPointerSegment(defId)
		};
	};
	const extractToDef = (entry) => {
		if (entry[1].schema.$ref) return;
		const seen = entry[1];
		const { ref, defId } = makeURI(entry);
		seen.def = { ...seen.schema };
		if (defId) seen.defId = defId;
		const schema = seen.schema;
		for (const key in schema) delete schema[key];
		schema.$ref = ref;
	};
	if (ctx.cycles === "throw") for (const entry of ctx.seen.entries()) {
		const seen = entry[1];
		if (seen.cycle) throw new Error(`Cycle detected: #/${seen.cycle?.join("/")}/<root>

Set the \`cycles\` parameter to \`"ref"\` to resolve cyclical schemas with defs.`);
	}
	for (const entry of ctx.seen.entries()) {
		const seen = entry[1];
		if (schema === entry[0]) {
			extractToDef(entry);
			continue;
		}
		if (ctx.external) {
			const ext = ctx.external.registry.get(entry[0])?.id;
			if (schema !== entry[0] && ext) {
				extractToDef(entry);
				continue;
			}
		}
		if (ctx.metadataRegistry.get(entry[0])?.id) {
			extractToDef(entry);
			continue;
		}
		if (seen.cycle) {
			extractToDef(entry);
			continue;
		}
		if (seen.count > 1) {
			if (ctx.reused === "ref") extractToDef(entry);
		}
	}
	if (ctx.external) ctx.sharedDefsExtractedFor = ctx.external;
}
/** Rewrites `anyOf: [{type: "a"}, {type: "b"}]` to `type: ["a", "b"]`, which every JSON Schema draft treats as equivalent and most consumers render far better for the nullable case. Only branches that are a bare type assertion qualify — anything carrying a constraint, `$ref`, `const` or metadata is left alone. Runs after `flattenRef`, so a branch an override decorated or `$defs` extraction turned into a `$ref` is no longer bare and correctly stays in `anyOf`. `oneOf` is excluded: `integer` and `number` overlap, so "exactly one" and "at least one" are not the same there. OpenAPI 3.0 is excluded: its `type` must be a single string. */
function compactTypeUnion(schema) {
	const options = schema.anyOf;
	if (!Array.isArray(options) || options.length === 0 || schema.type !== void 0) return;
	const types = [];
	for (const option of options) {
		if (!option || typeof option !== "object") return;
		compactTypeUnion(option);
		const keys = Object.keys(option);
		if (keys.length !== 1 || keys[0] !== "type") return;
		const type = option.type;
		for (const member of Array.isArray(type) ? type : [type]) {
			if (typeof member !== "string") return;
			if (!types.includes(member)) types.push(member);
		}
	}
	delete schema.anyOf;
	schema.type = types.length === 1 ? types[0] : types;
}
/** Keywords `foldIntersection` knows how to combine. Anything else — `$ref`, `patternProperties`,
* an annotation like `description` — makes a member unfoldable, so a constraint this does not
* understand leaves the `allOf` alone instead of being silently dropped or misattributed. */
var FOLDABLE_KEYS = /* @__PURE__ */ new Set([
	"type",
	"properties",
	"required",
	"additionalProperties"
]);
var UNION_KEYS = ["oneOf", "anyOf"];
/** A member's constraint on a key it does not declare itself. A `catchall` states one; `false`, an absent `additionalProperties`, and the empty schema a loose object emits state nothing. */
function undeclaredConstraint(member) {
	const extra = member.additionalProperties;
	if (extra === void 0 || extra === false || typeof extra !== "object" || extra === null) return null;
	return Object.keys(extra).length ? extra : null;
}
/** Combines object members into the single object they describe together, or returns `null` if any of them carries a keyword outside {@link FOLDABLE_KEYS}. */
function foldObjects(members) {
	const objects = [];
	for (const member of members) {
		if (typeof member !== "object" || member.type !== "object") return null;
		for (const key in member) if (!FOLDABLE_KEYS.has(key)) return null;
		objects.push(member);
	}
	const properties = {};
	const required = /* @__PURE__ */ new Set();
	for (const object of objects) {
		for (const key in object.properties) {
			if (Object.prototype.hasOwnProperty.call(properties, key)) continue;
			const parts = [];
			for (const other of objects) {
				const part = other.properties?.[key] ?? undeclaredConstraint(other);
				if (part === null || part === void 0) continue;
				if (!parts.some((seen) => JSON.stringify(seen) === JSON.stringify(part))) parts.push(part);
			}
			assignProp(properties, key, parts.length === 1 ? parts[0] : foldObjects(parts) ?? { allOf: parts });
		}
		for (const key of object.required ?? []) required.add(key);
	}
	const folded = {
		type: "object",
		properties
	};
	if (required.size) folded.required = [...required];
	if (objects.every((object) => object.additionalProperties === false)) folded.additionalProperties = false;
	else {
		const constraints = [];
		for (const object of objects) {
			const constraint = undeclaredConstraint(object);
			if (constraint && !constraints.some((seen) => JSON.stringify(seen) === JSON.stringify(constraint))) constraints.push(constraint);
		}
		if (constraints.length === 1) folded.additionalProperties = constraints[0];
		else if (constraints.length > 1) folded.additionalProperties = { allOf: constraints };
	}
	return folded;
}
/** `additionalProperties` in an `allOf` member sees only that member's own `properties`, so two
* closed object members reject each other's keys and the schema validates nothing. Zod's parser
* pools the key sets instead — `handleIntersectionResults` reports a key as unrecognized only when
* *every* side rejects it — so the emitted schema has to pool them too, and folding the members
* into one object is the encoding that says so on every target.
*
* This runs from `finalize`, after `extractDefs`, which is what keeps it clear of the `$ref`
* machinery: a member extracted into `$defs` is already a `$ref` by now and declines to fold, so it
* keeps its reference and its own closedness rather than being inlined as a stale copy. */
function foldIntersection(json) {
	const allOf = json.allOf;
	if (!Array.isArray(allOf) || allOf.length < 2) return;
	for (const key of FOLDABLE_KEYS) if (key in json) return;
	const unions = allOf.filter((m) => UNION_KEYS.some((k) => Array.isArray(m[k])));
	let folded = null;
	if (!unions.length) folded = foldObjects(allOf);
	else {
		const union = unions[0];
		const keyword = UNION_KEYS.find((k) => Array.isArray(union[k]));
		if (Object.keys(union).length !== 1) return;
		const rest = allOf.filter((m) => m !== union);
		const branches = union[keyword].map((branch) => foldObjects([...rest, branch]));
		if (branches.some((b) => !b)) return;
		folded = { [keyword]: branches };
	}
	if (!folded) return;
	delete json.allOf;
	assignProps(json, folded);
}
function finalize(ctx, schema) {
	const root = ctx.seen.get(schema);
	if (!root) throw new Error("Unprocessed schema. This is a bug in Zod.");
	const flattenRef = (zodSchema) => {
		const seen = ctx.seen.get(zodSchema);
		if (seen.ref === null) return;
		const schema = seen.def ?? seen.schema;
		const _cached = { ...schema };
		const ref = seen.ref;
		seen.ref = null;
		if (ref) {
			flattenRef(ref);
			const refSeen = ctx.seen.get(ref);
			const refSchema = refSeen.schema;
			if (refSchema.$ref && (ctx.target === "draft-07" || ctx.target === "draft-04" || ctx.target === "openapi-3.0")) {
				schema.allOf = schema.allOf ?? [];
				schema.allOf.push(refSchema);
			} else assignProps(schema, refSchema);
			assignProps(schema, _cached);
			if (zodSchema._zod.parent === ref) for (const key in schema) {
				if (key === "$ref" || key === "allOf") continue;
				if (!(key in _cached)) delete schema[key];
			}
			if (refSchema.$ref && refSeen.def) for (const key in schema) {
				if (key === "$ref" || key === "allOf") continue;
				if (key in refSeen.def && JSON.stringify(schema[key]) === JSON.stringify(refSeen.def[key])) delete schema[key];
			}
		}
		const parent = zodSchema._zod.parent;
		if (parent && parent !== ref) {
			flattenRef(parent);
			const parentSeen = ctx.seen.get(parent);
			if (parentSeen?.schema.$ref) {
				schema.$ref = parentSeen.schema.$ref;
				if (parentSeen.def) for (const key in schema) {
					if (key === "$ref" || key === "allOf") continue;
					if (key in parentSeen.def && JSON.stringify(schema[key]) === JSON.stringify(parentSeen.def[key])) delete schema[key];
				}
			}
		}
		ctx.override({
			zodSchema,
			jsonSchema: schema,
			path: seen.path ?? []
		});
	};
	if (!ctx.external || ctx.sharedEmitDoneFor !== ctx.external) {
		for (const entry of [...ctx.seen.entries()].reverse()) flattenRef(entry[0]);
		if (ctx.target !== "openapi-3.0") for (const entry of ctx.seen.entries()) compactTypeUnion(entry[1].def ?? entry[1].schema);
		for (const rewrite of ctx.deferred) rewrite();
		if (ctx.intersections.length) {
			const carriers = /* @__PURE__ */ new Map();
			for (const seen of ctx.seen.values()) for (const json of [seen.schema, seen.def]) {
				const allOf = json?.allOf;
				if (!Array.isArray(allOf)) continue;
				const existing = carriers.get(allOf);
				if (existing) existing.push(json);
				else carriers.set(allOf, [json]);
			}
			for (const allOf of ctx.intersections) for (const json of carriers.get(allOf) ?? []) foldIntersection(json);
		}
	}
	const result = {};
	if (ctx.target === "draft-2020-12") result.$schema = "https://json-schema.org/draft/2020-12/schema";
	else if (ctx.target === "draft-07") result.$schema = "http://json-schema.org/draft-07/schema#";
	else if (ctx.target === "draft-04") result.$schema = "http://json-schema.org/draft-04/schema#";
	else if (ctx.target === "openapi-3.0") {}
	if (ctx.external?.uri) {
		const id = ctx.external.registry.get(schema)?.id;
		if (!id) throw new Error("Schema is missing an `id` property");
		result.$id = ctx.external.uri(id);
	}
	assignProps(result, root.defId ? root.schema : root.def ?? root.schema);
	const rootMetaId = ctx.metadataRegistry.get(schema)?.id;
	if (rootMetaId !== void 0 && result.id === rootMetaId) delete result.id;
	const defs = ctx.external?.defs ?? {};
	if (!ctx.external || ctx.sharedEmitDoneFor !== ctx.external) for (const entry of ctx.seen.entries()) {
		const seen = entry[1];
		if (seen.def && seen.defId) {
			if (seen.def.id === seen.defId) delete seen.def.id;
			assignProp(defs, seen.defId, seen.def);
		}
	}
	if (ctx.external) ctx.sharedEmitDoneFor = ctx.external;
	if (ctx.external) {} else if (Object.keys(defs).length > 0) {
		if (ctx.target === "draft-2020-12") result.$defs = defs;
		else result.definitions = defs;
	}
	try {
		const finalized = JSON.parse(JSON.stringify(result));
		Object.defineProperty(finalized, "~standard", {
			value: {
				...schema["~standard"],
				jsonSchema: {
					input: createStandardJSONSchemaMethod(schema, "input", ctx.processors),
					output: createStandardJSONSchemaMethod(schema, "output", ctx.processors)
				}
			},
			enumerable: false,
			writable: false
		});
		return finalized;
	} catch (_err) {
		throw new Error("Error converting schema to JSON.");
	}
}
function isTransforming(_schema, _ctx) {
	const ctx = _ctx ?? { seen: /* @__PURE__ */ new Set() };
	if (ctx.seen.has(_schema)) return false;
	ctx.seen.add(_schema);
	const def = _schema._zod.def;
	if (def.type === "transform") return true;
	if (def.type === "array") return isTransforming(def.element, ctx);
	if (def.type === "set") return isTransforming(def.valueType, ctx);
	if (def.type === "lazy") return isTransforming(def.getter(), ctx);
	if (def.type === "promise" || def.type === "optional" || def.type === "nonoptional" || def.type === "nullable" || def.type === "readonly" || def.type === "default" || def.type === "prefault" || def.type === "catch") return isTransforming(def.innerType, ctx);
	if (def.type === "intersection") return isTransforming(def.left, ctx) || isTransforming(def.right, ctx);
	if (def.type === "record" || def.type === "map") return isTransforming(def.keyType, ctx) || isTransforming(def.valueType, ctx);
	if (def.type === "pipe") {
		if (_schema._zod.traits.has("$ZodCodec")) return true;
		return isTransforming(def.in, ctx) || isTransforming(def.out, ctx);
	}
	if (def.type === "object") {
		for (const key in def.shape) if (isTransforming(def.shape[key], ctx)) return true;
		return false;
	}
	if (def.type === "union") {
		for (const option of def.options) if (isTransforming(option, ctx)) return true;
		return false;
	}
	if (def.type === "tuple") {
		for (const item of def.items) if (isTransforming(item, ctx)) return true;
		if (def.rest && isTransforming(def.rest, ctx)) return true;
		return false;
	}
	return false;
}
/**
* Creates a toJSONSchema method for a schema instance.
* This encapsulates the logic of initializing context, processing, extracting defs, and finalizing.
*/
var createToJSONSchemaMethod = (schema, processors = {}) => (params) => {
	const ctx = initializeContext({
		...params,
		processors
	});
	processSchema(schema, ctx);
	extractDefs(ctx, schema);
	return finalize(ctx, schema);
};
var createStandardJSONSchemaMethod = (schema, io, processors = {}) => (params) => {
	const { libraryOptions, target } = params ?? {};
	const ctx = initializeContext({
		...libraryOptions ?? {},
		target,
		io,
		processors
	});
	processSchema(schema, ctx);
	extractDefs(ctx, schema);
	return finalize(ctx, schema);
};
// ../../node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/core/json-schema-processors.js
var narrowMin = (agg, key, value) => {
	if (agg[key] === void 0 || value > agg[key]) agg[key] = value;
};
var narrowMax = (agg, key, value) => {
	if (agg[key] === void 0 || value < agg[key]) agg[key] = value;
};
var narrowBoth = (agg, value) => {
	narrowMin(agg, "minimum", value);
	narrowMax(agg, "maximum", value);
};
var addDivisor = (agg, value) => {
	agg.multipleOf ?? (agg.multipleOf = []);
	if (!agg.multipleOf.includes(value)) agg.multipleOf.push(value);
};
var addPattern = (agg, pattern) => {
	agg.patterns ?? (agg.patterns = /* @__PURE__ */ new Set());
	agg.patterns.add(pattern);
};
var intersectMime = (agg, mime) => {
	agg.mime = agg.mime ? agg.mime.filter((m) => mime.includes(m)) : [...mime];
};
var setFormat = (agg, format) => {
	agg.format = format;
	if (format.includes("int")) agg.isInt = true;
};
var minContributor = (agg, def) => narrowMin(agg, "minimum", def.minimum);
var maxContributor = (agg, def) => narrowMax(agg, "maximum", def.maximum);
var formatContributor = (ranges) => (agg, def) => {
	setFormat(agg, def.format);
	const [minimum, maximum] = ranges[def.format];
	narrowMin(agg, "minimum", minimum);
	narrowMax(agg, "maximum", maximum);
};
var contributors = {
	greater_than: (agg, def) => narrowMin(agg, def.inclusive ? "minimum" : "exclusiveMinimum", def.value),
	less_than: (agg, def) => narrowMax(agg, def.inclusive ? "maximum" : "exclusiveMaximum", def.value),
	multiple_of: (agg, def) => addDivisor(agg, def.value),
	number_format: formatContributor(NUMBER_FORMAT_RANGES),
	bigint_format: formatContributor(BIGINT_FORMAT_RANGES),
	min_length: minContributor,
	max_length: maxContributor,
	length_equals: (agg, def) => narrowBoth(agg, def.length),
	min_size: minContributor,
	max_size: maxContributor,
	size_equals: (agg, def) => narrowBoth(agg, def.size),
	string_format: (agg, def) => {
		setFormat(agg, def.format);
		if (def.pattern) addPattern(agg, def.pattern);
		if (def.format === "base64" || def.format === "base64url") agg.contentEncoding = def.format;
		if (def.local || def.precision === -1) agg.laxFormat = true;
	},
	mime_type: (agg, def) => intersectMime(agg, def.mime)
};
function aggregateChecks(schema) {
	const agg = {};
	const def = schema._zod.def;
	const list = schema._zod.traits.has("$ZodCheck") ? [schema, ...def.checks ?? []] : def.checks ?? [];
	for (const ch of list) contributors[ch._zod.def.check]?.(agg, ch._zod.def);
	const bag = schema._zod.bag;
	if (bag.minimum !== void 0) narrowMin(agg, "minimum", bag.minimum);
	if (bag.exclusiveMinimum !== void 0) narrowMin(agg, "exclusiveMinimum", bag.exclusiveMinimum);
	if (bag.maximum !== void 0) narrowMax(agg, "maximum", bag.maximum);
	if (bag.exclusiveMaximum !== void 0) narrowMax(agg, "exclusiveMaximum", bag.exclusiveMaximum);
	if (bag.multipleOf !== void 0) addDivisor(agg, bag.multipleOf);
	if (bag.format !== void 0) {
		agg.format ?? (agg.format = bag.format);
		if (bag.format.includes("int")) agg.isInt = true;
	}
	if (bag.mime) intersectMime(agg, bag.mime);
	for (const pattern of bag.patterns ?? []) addPattern(agg, pattern);
	return agg;
}
var formatMap = {
	guid: "uuid",
	url: "uri",
	datetime: "date-time",
	json_string: "json-string",
	regex: ""
};
var exactPatterns = /* @__PURE__ */ new Map([[base64Charset, base64], [base64urlCharset, base64url]]);
var exactPattern = (p) => exactPatterns.get(p) ?? p;
var stringProcessor = (schema, ctx, _json, _params) => {
	const json = _json;
	json.type = "string";
	const { minimum, maximum, format, patterns, contentEncoding, laxFormat } = aggregateChecks(schema);
	if (typeof minimum === "number") json.minLength = minimum;
	if (typeof maximum === "number") json.maxLength = maximum;
	if (format) {
		json.format = formatMap[format] ?? format;
		if (json.format === "") delete json.format;
		if (format === "time" || laxFormat) delete json.format;
	}
	if (contentEncoding) json.contentEncoding = contentEncoding;
	if (patterns && patterns.size > 0) {
		const patternList = [...patterns].map(exactPattern);
		if (patternList.length === 1) json.pattern = patternList[0].source;
		else if (patternList.length > 1) json.allOf = [...patternList.map((regex) => ({
			...ctx.target === "draft-07" || ctx.target === "draft-04" || ctx.target === "openapi-3.0" ? { type: "string" } : {},
			pattern: regex.source
		}))];
	}
};
var numberProcessor = (schema, ctx, _json, params) => {
	const json = _json;
	const { minimum, maximum, multipleOf, exclusiveMaximum, exclusiveMinimum, isInt } = aggregateChecks(schema);
	json.type = isInt ? "integer" : "number";
	const exMin = typeof exclusiveMinimum === "number" && exclusiveMinimum >= (minimum ?? Number.NEGATIVE_INFINITY);
	const exMax = typeof exclusiveMaximum === "number" && exclusiveMaximum <= (maximum ?? Number.POSITIVE_INFINITY);
	const legacy = ctx.target === "draft-04" || ctx.target === "openapi-3.0";
	if (exMin) {
		if (legacy) {
			json.minimum = exclusiveMinimum;
			json.exclusiveMinimum = true;
		} else json.exclusiveMinimum = exclusiveMinimum;
	} else if (typeof minimum === "number") json.minimum = minimum;
	if (exMax) {
		if (legacy) {
			json.maximum = exclusiveMaximum;
			json.exclusiveMaximum = true;
		} else json.exclusiveMaximum = exclusiveMaximum;
	} else if (typeof maximum === "number") json.maximum = maximum;
	if (multipleOf) {
		const divisors = /* @__PURE__ */ new Set();
		for (const divisor of multipleOf) if (Number.isFinite(divisor) && divisor !== 0) divisors.add(Math.abs(divisor));
		else handleUnrepresentable(schema, ctx, json, params, `A multipleOf divisor of ${divisor} cannot be represented in JSON Schema`);
		const [first, ...rest] = divisors;
		if (first !== void 0) json.multipleOf = first;
		if (rest.length) json.allOf = [...json.allOf ?? [], ...rest.map((m) => ({ multipleOf: m }))];
	}
};
var booleanProcessor = (_schema, _ctx, json, _params) => {
	json.type = "boolean";
};
var neverProcessor = (_schema, _ctx, json, _params) => {
	json.not = {};
};
var enumProcessor = (schema, _ctx, json, _params) => {
	const values = getEnumValues(schema._zod.def.entries);
	if (values.length === 0) {
		json.not = {};
		return;
	}
	if (values.every((v) => typeof v === "number")) json.type = "number";
	if (values.every((v) => typeof v === "string")) json.type = "string";
	json.enum = values;
};
var literalProcessor = (schema, ctx, json, params) => {
	const def = schema._zod.def;
	if (def.values.length === 0) {
		json.not = {};
		return;
	}
	const vals = [];
	for (const val of def.values) if (val === void 0) {
		if (handleUnrepresentable(schema, ctx, json, params, "Literal `undefined` cannot be represented in JSON Schema")) return;
	} else if (typeof val === "bigint") {
		if (handleUnrepresentable(schema, ctx, json, params, "BigInt literals cannot be represented in JSON Schema")) return;
		vals.push(Number(val));
	} else vals.push(val);
	if (vals.length === 0) {} else if (vals.length === 1) {
		const val = vals[0];
		json.type = val === null ? "null" : typeof val;
		if (ctx.target === "draft-04" || ctx.target === "openapi-3.0") json.enum = [val];
		else json.const = val;
	} else {
		if (vals.every((v) => typeof v === "number")) json.type = "number";
		if (vals.every((v) => typeof v === "string")) json.type = "string";
		if (vals.every((v) => typeof v === "boolean")) json.type = "boolean";
		if (vals.every((v) => v === null)) json.type = "null";
		json.enum = vals;
	}
};
var customProcessor = (schema, ctx, json, params) => {
	handleUnrepresentable(schema, ctx, json, params, "Custom types cannot be represented in JSON Schema");
};
var transformProcessor = (schema, ctx, json, params) => {
	handleUnrepresentable(schema, ctx, json, params, "Transforms cannot be represented in JSON Schema");
};
var arrayProcessor = (schema, ctx, _json, params) => {
	const json = _json;
	const def = schema._zod.def;
	const { minimum, maximum } = aggregateChecks(schema);
	if (typeof minimum === "number") json.minItems = minimum;
	if (typeof maximum === "number") json.maxItems = maximum;
	json.type = "array";
	json.items = processSchema(def.element, ctx, {
		...params,
		path: [...params.path, "items"]
	});
};
function inputOptin(schema) {
	const def = schema._zod.def;
	if (def.type === "pipe" && def.in._zod.traits.has("$ZodTransform")) return inputOptin(def.out);
	if (def.type === "catch") return inputOptin(def.innerType);
	return schema._zod.optin;
}
var objectProcessor = (schema, ctx, _json, params) => {
	const json = _json;
	const def = schema._zod.def;
	const shape = def.shape;
	if (Object.getOwnPropertySymbols(shape).length && handleUnrepresentable(schema, ctx, json, params, "Symbol keys cannot be represented in JSON Schema")) return;
	json.type = "object";
	json.properties = {};
	for (const key in shape) assignProp(json.properties, key, processSchema(shape[key], ctx, {
		...params,
		path: [
			...params.path,
			"properties",
			key
		]
	}));
	const requiredKeys = [];
	for (const key of Object.keys(shape)) {
		const field = def.shape[key];
		if (ctx.io === "input" ? inputOptin(field) === void 0 : field._zod.optout === void 0) requiredKeys.push(key);
	}
	if (requiredKeys.length > 0) json.required = requiredKeys;
	if (def.catchall?._zod.def.type === "never") json.additionalProperties = false;
	else if (!def.catchall) {
		if (ctx.io === "output") json.additionalProperties = false;
	} else if (def.catchall) json.additionalProperties = processSchema(def.catchall, ctx, {
		...params,
		path: [...params.path, "additionalProperties"]
	});
};
var unionProcessor = (schema, ctx, json, params) => {
	const def = schema._zod.def;
	const isExclusive = def.inclusive === false;
	const options = def.options.map((x, i) => processSchema(x, ctx, {
		...params,
		path: [
			...params.path,
			isExclusive ? "oneOf" : "anyOf",
			i
		]
	}));
	if (isExclusive) json.oneOf = options;
	else json.anyOf = options;
};
var intersectionProcessor = (schema, ctx, json, params) => {
	const def = schema._zod.def;
	const a = processSchema(def.left, ctx, {
		...params,
		path: [
			...params.path,
			"allOf",
			0
		]
	});
	const b = processSchema(def.right, ctx, {
		...params,
		path: [
			...params.path,
			"allOf",
			1
		]
	});
	const isSimpleIntersection = (val) => "allOf" in val && Object.keys(val).length === 1;
	const allOf = [...isSimpleIntersection(a) ? a.allOf : [a], ...isSimpleIntersection(b) ? b.allOf : [b]];
	json.allOf = allOf;
	ctx.intersections.push(allOf);
};
/** JSON object keys are always strings, so a numeric record key schema is re-expressed over the
* numeric-string form the record parser matches. Deferred to `finalize`, after the flatten: a key
* behind a wrapper only carries its own `type` before then, and a union key only has its branches.
*
* A numeric bound cannot apply to a property name, so `minimum` and its siblings are dropped rather
* than carried over: keeping them beside `type: "string"` reproduces the match-nothing schema this
* exists to fix. A key that carries one therefore emits wider than the record parses — `z.record(z.number().min(5), V)`
* accepts `"3"` — which is the deliberate trade, since throwing on it would reject an ordinary schema
* outright. */
function stringifyKeyNames(bySchema, json, visited) {
	if (json.$ref) {
		if (visited.has(json)) return json;
		visited.add(json);
		const def = bySchema.get(json)?.def;
		if (!def) return json;
		const inlined = stringifyKeyNames(bySchema, def, visited);
		return inlined === def ? json : inlined;
	}
	for (const keyword of ["anyOf", "oneOf"]) {
		const branches = json[keyword];
		if (!Array.isArray(branches)) continue;
		const mapped = branches.map((branch) => stringifyKeyNames(bySchema, branch, visited));
		if (mapped.some((branch, i) => branch !== branches[i])) json = {
			...json,
			[keyword]: mapped
		};
	}
	const types = Array.isArray(json.type) ? json.type : [json.type];
	const numericType = !types.includes("string") && types.some((t) => t === "number" || t === "integer");
	const values = json.enum ?? (json.const !== void 0 ? [json.const] : void 0);
	if (!numericType && !values?.some((v) => typeof v === "number")) return json;
	const { minimum, maximum, exclusiveMinimum, exclusiveMaximum, multipleOf, format, id, ...rest } = json;
	if (rest.enum) rest.enum = rest.enum.map((v) => typeof v === "number" ? String(v) : v);
	else if (typeof rest.const === "number") rest.const = String(rest.const);
	if (!numericType) return rest;
	rest.type = "string";
	if (!values) rest.pattern = (types.includes("number") ? number$1 : integer$1).source;
	return rest;
}
/** Every record of one conversion, so the carriers are found in a single pass rather than once per record. */
var pendingRecords = /* @__PURE__ */ new WeakMap();
function rewriteKeyNames(ctx) {
	const bySchema = /* @__PURE__ */ new Map();
	for (const entry of ctx.seen.values()) if (entry.def && !bySchema.has(entry.schema)) bySchema.set(entry.schema, entry);
	const rewrites = /* @__PURE__ */ new Map();
	for (const record of pendingRecords.get(ctx) ?? []) {
		const seen = ctx.seen.get(record);
		const names = (seen?.def ?? seen?.schema)?.propertyNames;
		if (!names || names === true || rewrites.has(names)) continue;
		const rewritten = stringifyKeyNames(bySchema, names, /* @__PURE__ */ new Set());
		if (rewritten !== names) rewrites.set(names, rewritten);
	}
	if (!rewrites.size) return;
	for (const entry of ctx.seen.values()) for (const carrier of [entry.schema, entry.def]) {
		const rewritten = carrier && rewrites.get(carrier.propertyNames);
		if (rewritten) carrier.propertyNames = rewritten;
	}
}
var recordProcessor = (schema, ctx, _json, params) => {
	const json = _json;
	const def = schema._zod.def;
	json.type = "object";
	const keyType = def.keyType;
	const patterns = aggregateChecks(keyType).patterns;
	if (def.mode === "loose" && patterns && patterns.size > 0) {
		const valueSchema = processSchema(def.valueType, ctx, {
			...params,
			path: [
				...params.path,
				"patternProperties",
				"*"
			]
		});
		json.patternProperties = {};
		for (const pattern of patterns) assignProp(json.patternProperties, exactPattern(pattern).source, valueSchema);
	} else {
		if (ctx.target === "draft-07" || ctx.target === "draft-2020-12") {
			json.propertyNames = processSchema(def.keyType, ctx, {
				...params,
				path: [...params.path, "propertyNames"]
			});
			let pending = pendingRecords.get(ctx);
			if (!pending) {
				pending = [];
				pendingRecords.set(ctx, pending);
				ctx.deferred.push(() => rewriteKeyNames(ctx));
			}
			pending.push(schema);
		}
		json.additionalProperties = processSchema(def.valueType, ctx, {
			...params,
			path: [...params.path, "additionalProperties"]
		});
	}
	const keyValues = keyType._zod.values;
	const omittableOnInput = ctx.io === "input" && inputOptin(def.valueType) !== void 0;
	if (keyValues && !def.partial && !omittableOnInput) {
		const validKeyValues = [...keyValues].filter((v) => typeof v === "string" || typeof v === "number");
		if (validKeyValues.length > 0) json.required = validKeyValues.map(String);
	}
};
var nullableProcessor = (schema, ctx, json, params) => {
	const def = schema._zod.def;
	const inner = processSchema(def.innerType, ctx, params);
	const seen = ctx.seen.get(schema);
	if (ctx.target === "openapi-3.0") {
		seen.ref = def.innerType;
		json.nullable = true;
	} else json.anyOf = [inner, { type: "null" }];
};
var nonoptionalProcessor = (schema, ctx, _json, params) => {
	const def = schema._zod.def;
	processSchema(def.innerType, ctx, params);
	const seen = ctx.seen.get(schema);
	seen.ref = def.innerType;
};
/** Round-trips a default value through JSON so the emitted schema is guaranteed to be valid JSON.
* A BigInt has no reliable encoding, so it goes through `unrepresentable` like any other
* unrepresentable value. Returns a sentinel when the caller must not write a default of its own. */
var UNREPRESENTABLE_DEFAULT = Symbol();
function serializeDefaultValue(value, schema, ctx, json, params) {
	let unrepresentable = false;
	const serialized = JSON.stringify(value, (_, val) => {
		if (typeof val !== "bigint") return val;
		unrepresentable = true;
		return null;
	});
	if (!unrepresentable) return JSON.parse(serialized);
	handleUnrepresentable(schema, ctx, json, params, "BigInt defaults cannot be represented in JSON Schema");
	return UNREPRESENTABLE_DEFAULT;
}
var defaultProcessor = (schema, ctx, json, params) => {
	const def = schema._zod.def;
	processSchema(def.innerType, ctx, params);
	const seen = ctx.seen.get(schema);
	seen.ref = def.innerType;
	const value = serializeDefaultValue(def.defaultValue, schema, ctx, json, params);
	if (value !== UNREPRESENTABLE_DEFAULT) json.default = value;
};
var prefaultProcessor = (schema, ctx, json, params) => {
	const def = schema._zod.def;
	processSchema(def.innerType, ctx, params);
	const seen = ctx.seen.get(schema);
	seen.ref = def.innerType;
	if (ctx.io !== "input") return;
	const value = serializeDefaultValue(def.defaultValue, schema, ctx, json, params);
	if (value !== UNREPRESENTABLE_DEFAULT) json._prefault = value;
};
var catchProcessor = (schema, ctx, json, params) => {
	const def = schema._zod.def;
	processSchema(def.innerType, ctx, params);
	const seen = ctx.seen.get(schema);
	seen.ref = def.innerType;
	let catchValue;
	try {
		catchValue = def.catchValue(void 0);
	} catch {
		handleUnrepresentable(schema, ctx, json, params, "Dynamic catch values are not supported in JSON Schema");
		return;
	}
	json.default = catchValue;
};
var pipeProcessor = (schema, ctx, _json, params) => {
	const def = schema._zod.def;
	const inIsTransform = def.in._zod.traits.has("$ZodTransform");
	const innerType = ctx.io === "input" ? inIsTransform ? def.out : def.in : def.out;
	processSchema(innerType, ctx, params);
	const seen = ctx.seen.get(schema);
	seen.ref = innerType;
};
var readonlyProcessor = (schema, ctx, json, params) => {
	const def = schema._zod.def;
	processSchema(def.innerType, ctx, params);
	const seen = ctx.seen.get(schema);
	seen.ref = def.innerType;
	json.readOnly = true;
};
var optionalProcessor = (schema, ctx, _json, params) => {
	const def = schema._zod.def;
	processSchema(def.innerType, ctx, params);
	const seen = ctx.seen.get(schema);
	seen.ref = def.innerType;
};
// ../../node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/classic/errors.js
var _installedErrorProtos = /* @__PURE__ */ new WeakSet([Object.prototype, Error.prototype]);
function _lazyMethod(proto, key, make) {
	Object.defineProperty(proto, key, {
		configurable: true,
		enumerable: false,
		get() {
			const value = make(this);
			Object.defineProperty(this, key, {
				value,
				configurable: true,
				writable: true
			});
			return value;
		},
		set(value) {
			Object.defineProperty(this, key, {
				value,
				configurable: true,
				writable: true
			});
		}
	});
}
var initializer = (inst, issues) => {
	$ZodError.init(inst, issues);
	inst.name = "ZodError";
	const proto = Object.getPrototypeOf(inst);
	if (_installedErrorProtos.has(proto)) return;
	_installedErrorProtos.add(proto);
	_lazyMethod(proto, "format", (self) => (mapper) => formatError(self, mapper));
	_lazyMethod(proto, "flatten", (self) => (mapper) => flattenError(self, mapper));
	_lazyMethod(proto, "addIssue", (self) => (issue) => {
		self.issues.push(issue);
		self.message = JSON.stringify(self.issues, jsonStringifyReplacer, 2);
	});
	_lazyMethod(proto, "addIssues", (self) => (issues) => {
		self.issues.push(...issues);
		self.message = JSON.stringify(self.issues, jsonStringifyReplacer, 2);
	});
	Object.defineProperty(proto, "isEmpty", {
		configurable: true,
		enumerable: false,
		get() {
			return this.issues.length === 0;
		}
	});
};
var ZodRealError = /*@__PURE__*/ $constructor("ZodError", initializer, void 0, { Parent: Error });
// ../../node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/classic/parse.js
var parse = /* @__PURE__ */ _parse(ZodRealError);
var parseAsync = /* @__PURE__ */ _parseAsync(ZodRealError);
var safeParse = /* @__PURE__ */ _safeParse(ZodRealError);
var safeParseAsync = /* @__PURE__ */ _safeParseAsync(ZodRealError);
var encode = /* @__PURE__ */ _encode(ZodRealError);
var decode = /* @__PURE__ */ _decode(ZodRealError);
var encodeAsync = /* @__PURE__ */ _encodeAsync(ZodRealError);
var decodeAsync = /* @__PURE__ */ _decodeAsync(ZodRealError);
var safeEncode = /* @__PURE__ */ _safeEncode(ZodRealError);
var safeDecode = /* @__PURE__ */ _safeDecode(ZodRealError);
var safeEncodeAsync = /* @__PURE__ */ _safeEncodeAsync(ZodRealError);
var safeDecodeAsync = /* @__PURE__ */ _safeDecodeAsync(ZodRealError);
// ../../node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/classic/schemas.js
function _ensureDefaultLocale() {
	if (!globalConfig.localeError) config(en_default());
}
function _ensureDefaultMemoizer() {
	if (!globalConfig.memoizer) config({ memoizer: memoizer() });
}
var ZodType = /*@__PURE__*/ $constructor("ZodType", (inst, def) => {
	_ensureDefaultLocale();
	$ZodType.init(inst, def);
	inst.def = def;
	inst.type = def.type;
	return inst;
}, {
	check(...chks) {
		const def = this.def;
		return this.clone(mergeDefs(def, { checks: [...def.checks ?? [], ...chks.map((ch) => typeof ch === "function" ? { _zod: {
			check: ch,
			def: { check: "custom" },
			onattach: []
		} } : ch)] }), { parent: true });
	},
	with(...chks) {
		return this.check(...chks);
	},
	clone(def, params) {
		return clone(this, def, params);
	},
	brand() {
		return this;
	},
	register(reg, meta) {
		reg.add(this, meta);
		return this;
	},
	refine(check, params) {
		return this.check(refine(check, params));
	},
	superRefine(refinement, params) {
		return this.check(superRefine(refinement, params));
	},
	overwrite(fn) {
		return this.check(/* @__PURE__ */ _overwrite(fn));
	},
	optional() {
		return optional(this);
	},
	exactOptional() {
		return exactOptional(this);
	},
	nullable() {
		return nullable$1(this);
	},
	nullish() {
		return optional(nullable$1(this));
	},
	nonoptional(params) {
		return nonoptional(this, params);
	},
	array() {
		return array(this);
	},
	or(arg) {
		return union([this, arg]);
	},
	and(arg) {
		return intersection(this, arg);
	},
	transform(tx) {
		return pipe(this, transform(tx));
	},
	default(d) {
		return _default(this, d);
	},
	prefault(d) {
		return prefault(this, d);
	},
	catch(params) {
		return _catch(this, params);
	},
	pipe(target) {
		return pipe(this, target);
	},
	readonly() {
		return readonly(this);
	},
	describe(description) {
		const cl = this.clone();
		globalRegistry.add(cl, { description });
		return cl;
	},
	meta(...args) {
		if (args.length === 0) return globalRegistry.get(this);
		const cl = this.clone();
		globalRegistry.add(cl, args[0]);
		return cl;
	},
	isOptional() {
		return this.safeParse(void 0).success;
	},
	isNullable() {
		return this.safeParse(null).success;
	},
	apply(fn, ...args) {
		return args.length === 0 ? fn(this) : fn(this, ...args);
	},
	get "~standard"() {
		return hide(this, "~standard", {
			...standardProps(this),
			jsonSchema: {
				input: createStandardJSONSchemaMethod(this, "input"),
				output: createStandardJSONSchemaMethod(this, "output")
			}
		});
	},
	set "~standard"(value) {
		own(this, "~standard", value);
	},
	parse: function _parse(data, params) {
		return parse(this, data, params, { callee: _parse });
	},
	parseAsync: async function _parseAsync(data, params) {
		return await parseAsync(this, data, params, { callee: _parseAsync });
	},
	safeParse(data, params) {
		return safeParse(this, data, params);
	},
	async safeParseAsync(data, params) {
		return safeParseAsync(this, data, params);
	},
	get spa() {
		return this?.safeParseAsync;
	},
	set spa(value) {
		own(this, "spa", value);
	},
	validate(data, params) {
		return validate(this, data, params);
	},
	validateAsync(data, params) {
		return validateAsync$1(this, data, params);
	},
	encode: function _encode(data, params) {
		return encode(this, data, params, { callee: _encode });
	},
	decode: function _decode(data, params) {
		return decode(this, data, params, { callee: _decode });
	},
	encodeAsync: async function _encodeAsync(data, params) {
		return await encodeAsync(this, data, params, { callee: _encodeAsync });
	},
	decodeAsync: async function _decodeAsync(data, params) {
		return await decodeAsync(this, data, params, { callee: _decodeAsync });
	},
	safeEncode(data, params) {
		return safeEncode(this, data, params);
	},
	safeDecode(data, params) {
		return safeDecode(this, data, params);
	},
	async safeEncodeAsync(data, params) {
		return safeEncodeAsync(this, data, params);
	},
	async safeDecodeAsync(data, params) {
		return safeDecodeAsync(this, data, params);
	},
	toJSONSchema(params) {
		return createToJSONSchemaMethod(this, {})(params);
	},
	get description() {
		return globalRegistry.get(this)?.description;
	},
	get _def() {
		return this._zod.def;
	}
});
/** @internal */
var _ZodString = /*@__PURE__*/ $constructor("_ZodString", (inst, def) => {
	$ZodString.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => stringProcessor(inst, ctx, json, params);
}, /*@__PURE__*/ derived({
	format: (inst) => aggregateChecks(inst).format ?? null,
	minLength: (inst) => aggregateChecks(inst).minimum ?? null,
	maxLength: (inst) => aggregateChecks(inst).maximum ?? null
}, {
	regex(...args) {
		return this.check(/* @__PURE__ */ _regex(...args));
	},
	includes(...args) {
		return this.check(/* @__PURE__ */ _includes(...args));
	},
	startsWith(...args) {
		return this.check(/* @__PURE__ */ _startsWith(...args));
	},
	endsWith(...args) {
		return this.check(/* @__PURE__ */ _endsWith(...args));
	},
	min(...args) {
		return this.check(/* @__PURE__ */ _minLength(...args));
	},
	max(...args) {
		return this.check(/* @__PURE__ */ _maxLength(...args));
	},
	length(...args) {
		return this.check(/* @__PURE__ */ _length(...args));
	},
	nonempty(...args) {
		return this.check(/* @__PURE__ */ _minLength(1, ...args));
	},
	lowercase(params) {
		return this.check(/* @__PURE__ */ _lowercase(params));
	},
	uppercase(params) {
		return this.check(/* @__PURE__ */ _uppercase(params));
	},
	trim() {
		return this.check(/* @__PURE__ */ _trim());
	},
	normalize(...args) {
		return this.check(/* @__PURE__ */ _normalize(...args));
	},
	toLowerCase() {
		return this.check(/* @__PURE__ */ _toLowerCase());
	},
	toUpperCase() {
		return this.check(/* @__PURE__ */ _toUpperCase());
	},
	slugify() {
		return this.check(/* @__PURE__ */ _slugify());
	}
}));
var ZodString = /*@__PURE__*/ $constructor("ZodString", (inst, def) => {
	$ZodString.init(inst, def);
	_ZodString.init(inst, def);
}, {
	email(params) {
		return this.check(/* @__PURE__ */ _email(ZodEmail, params));
	},
	url(params) {
		return this.check(/* @__PURE__ */ _url(ZodURL, params));
	},
	jwt(params) {
		return this.check(/* @__PURE__ */ _jwt(ZodJWT, params));
	},
	emoji(params) {
		return this.check(/* @__PURE__ */ _emoji(ZodEmoji, params));
	},
	guid(params) {
		return this.check(/* @__PURE__ */ _guid(ZodGUID, params));
	},
	uuid(params) {
		return this.check(/* @__PURE__ */ _uuid(ZodUUID, params));
	},
	uuidv4(params) {
		return this.check(/* @__PURE__ */ _uuidv4(ZodUUID, params));
	},
	uuidv6(params) {
		return this.check(/* @__PURE__ */ _uuidv6(ZodUUID, params));
	},
	uuidv7(params) {
		return this.check(/* @__PURE__ */ _uuidv7(ZodUUID, params));
	},
	nanoid(params) {
		return this.check(/* @__PURE__ */ _nanoid(ZodNanoID, params));
	},
	cuid(params) {
		return this.check(/* @__PURE__ */ _cuid(ZodCUID, params));
	},
	cuid2(params) {
		return this.check(/* @__PURE__ */ _cuid2(ZodCUID2, params));
	},
	ulid(params) {
		return this.check(/* @__PURE__ */ _ulid(ZodULID, params));
	},
	base64(params) {
		return this.check(/* @__PURE__ */ _base64(ZodBase64, params));
	},
	base64url(params) {
		return this.check(/* @__PURE__ */ _base64url(ZodBase64URL, params));
	},
	xid(params) {
		return this.check(/* @__PURE__ */ _xid(ZodXID, params));
	},
	ksuid(params) {
		return this.check(/* @__PURE__ */ _ksuid(ZodKSUID, params));
	},
	ipv4(params) {
		return this.check(/* @__PURE__ */ _ipv4(ZodIPv4, params));
	},
	ipv6(params) {
		return this.check(/* @__PURE__ */ _ipv6(ZodIPv6, params));
	},
	cidrv4(params) {
		return this.check(/* @__PURE__ */ _cidrv4(ZodCIDRv4, params));
	},
	cidrv6(params) {
		return this.check(/* @__PURE__ */ _cidrv6(ZodCIDRv6, params));
	},
	e164(params) {
		return this.check(/* @__PURE__ */ _e164(ZodE164, params));
	},
	datetime(params) {
		return this.check(/* @__PURE__ */ _isoDateTime(ZodISODateTime, params));
	},
	date(params) {
		return this.check(/* @__PURE__ */ _isoDate(ZodISODate, params));
	},
	time(params) {
		return this.check(/* @__PURE__ */ _isoTime(ZodISOTime, params));
	},
	duration(params) {
		return this.check(/* @__PURE__ */ _isoDuration(ZodISODuration, params));
	}
});
function string(params) {
	return /* @__PURE__ */ _string(ZodString, params);
}
var ZodStringFormat = /*@__PURE__*/ $constructor("ZodStringFormat", (inst, def) => {
	$ZodStringFormat.init(inst, def);
	_ZodString.init(inst, def);
});
var ZodISODateTime = /*@__PURE__*/ $constructor("ZodISODateTime", (inst, def) => {
	$ZodISODateTime.init(inst, def);
	ZodStringFormat.init(inst, def);
});
var ZodISODate = /*@__PURE__*/ $constructor("ZodISODate", (inst, def) => {
	$ZodISODate.init(inst, def);
	ZodStringFormat.init(inst, def);
});
var ZodISOTime = /*@__PURE__*/ $constructor("ZodISOTime", (inst, def) => {
	$ZodISOTime.init(inst, def);
	ZodStringFormat.init(inst, def);
});
var ZodISODuration = /*@__PURE__*/ $constructor("ZodISODuration", (inst, def) => {
	$ZodISODuration.init(inst, def);
	ZodStringFormat.init(inst, def);
});
var ZodEmail = /*@__PURE__*/ $constructor("ZodEmail", (inst, def) => {
	$ZodEmail.init(inst, def);
	ZodStringFormat.init(inst, def);
});
var ZodGUID = /*@__PURE__*/ $constructor("ZodGUID", (inst, def) => {
	$ZodGUID.init(inst, def);
	ZodStringFormat.init(inst, def);
});
var ZodUUID = /*@__PURE__*/ $constructor("ZodUUID", (inst, def) => {
	$ZodUUID.init(inst, def);
	ZodStringFormat.init(inst, def);
});
function uuid$1(params) {
	return /* @__PURE__ */ _uuid(ZodUUID, params);
}
var ZodURL = /*@__PURE__*/ $constructor("ZodURL", (inst, def) => {
	$ZodURL.init(inst, def);
	ZodStringFormat.init(inst, def);
});
var ZodEmoji = /*@__PURE__*/ $constructor("ZodEmoji", (inst, def) => {
	$ZodEmoji.init(inst, def);
	ZodStringFormat.init(inst, def);
});
var ZodNanoID = /*@__PURE__*/ $constructor("ZodNanoID", (inst, def) => {
	$ZodNanoID.init(inst, def);
	ZodStringFormat.init(inst, def);
});
/**
* @deprecated CUID v1 is deprecated by its authors due to information leakage
* (timestamps embedded in the id). Use {@link ZodCUID2} instead.
* See https://github.com/paralleldrive/cuid.
*/
var ZodCUID = /*@__PURE__*/ $constructor("ZodCUID", (inst, def) => {
	$ZodCUID.init(inst, def);
	ZodStringFormat.init(inst, def);
});
var ZodCUID2 = /*@__PURE__*/ $constructor("ZodCUID2", (inst, def) => {
	$ZodCUID2.init(inst, def);
	ZodStringFormat.init(inst, def);
});
var ZodULID = /*@__PURE__*/ $constructor("ZodULID", (inst, def) => {
	$ZodULID.init(inst, def);
	ZodStringFormat.init(inst, def);
});
var ZodXID = /*@__PURE__*/ $constructor("ZodXID", (inst, def) => {
	$ZodXID.init(inst, def);
	ZodStringFormat.init(inst, def);
});
var ZodKSUID = /*@__PURE__*/ $constructor("ZodKSUID", (inst, def) => {
	$ZodKSUID.init(inst, def);
	ZodStringFormat.init(inst, def);
});
var ZodIPv4 = /*@__PURE__*/ $constructor("ZodIPv4", (inst, def) => {
	$ZodIPv4.init(inst, def);
	ZodStringFormat.init(inst, def);
});
var ZodIPv6 = /*@__PURE__*/ $constructor("ZodIPv6", (inst, def) => {
	$ZodIPv6.init(inst, def);
	ZodStringFormat.init(inst, def);
});
var ZodCIDRv4 = /*@__PURE__*/ $constructor("ZodCIDRv4", (inst, def) => {
	$ZodCIDRv4.init(inst, def);
	ZodStringFormat.init(inst, def);
});
var ZodCIDRv6 = /*@__PURE__*/ $constructor("ZodCIDRv6", (inst, def) => {
	$ZodCIDRv6.init(inst, def);
	ZodStringFormat.init(inst, def);
});
var ZodBase64 = /*@__PURE__*/ $constructor("ZodBase64", (inst, def) => {
	$ZodBase64.init(inst, def);
	ZodStringFormat.init(inst, def);
});
var ZodBase64URL = /*@__PURE__*/ $constructor("ZodBase64URL", (inst, def) => {
	$ZodBase64URL.init(inst, def);
	ZodStringFormat.init(inst, def);
});
var ZodE164 = /*@__PURE__*/ $constructor("ZodE164", (inst, def) => {
	$ZodE164.init(inst, def);
	ZodStringFormat.init(inst, def);
});
var ZodJWT = /*@__PURE__*/ $constructor("ZodJWT", (inst, def) => {
	$ZodJWT.init(inst, def);
	ZodStringFormat.init(inst, def);
});
var ZodNumber = /*@__PURE__*/ $constructor("ZodNumber", (inst, def) => {
	$ZodNumber.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => numberProcessor(inst, ctx, json, params);
	inst.isFinite = true;
}, /*@__PURE__*/ derived({
	minValue: (inst) => {
		const { minimum, exclusiveMinimum } = aggregateChecks(inst);
		return Math.max(minimum ?? Number.NEGATIVE_INFINITY, exclusiveMinimum ?? Number.NEGATIVE_INFINITY);
	},
	maxValue: (inst) => {
		const { maximum, exclusiveMaximum } = aggregateChecks(inst);
		return Math.min(maximum ?? Number.POSITIVE_INFINITY, exclusiveMaximum ?? Number.POSITIVE_INFINITY);
	},
	isInt: (inst) => {
		const { isInt, multipleOf } = aggregateChecks(inst);
		return !!isInt || !!multipleOf?.some(Number.isSafeInteger);
	},
	format: (inst) => aggregateChecks(inst).format ?? null
}, {
	gt(value, params) {
		return this.check(/* @__PURE__ */ _gt(value, params));
	},
	gte(value, params) {
		return this.check(/* @__PURE__ */ _gte(value, params));
	},
	min(value, params) {
		return this.check(/* @__PURE__ */ _gte(value, params));
	},
	lt(value, params) {
		return this.check(/* @__PURE__ */ _lt(value, params));
	},
	lte(value, params) {
		return this.check(/* @__PURE__ */ _lte(value, params));
	},
	max(value, params) {
		return this.check(/* @__PURE__ */ _lte(value, params));
	},
	int(params) {
		return this.check(int(params));
	},
	safe(params) {
		return this.check(int(params));
	},
	positive(params) {
		return this.check(/* @__PURE__ */ _gt(0, params));
	},
	nonnegative(params) {
		return this.check(/* @__PURE__ */ _gte(0, params));
	},
	negative(params) {
		return this.check(/* @__PURE__ */ _lt(0, params));
	},
	nonpositive(params) {
		return this.check(/* @__PURE__ */ _lte(0, params));
	},
	multipleOf(value, params) {
		return this.check(/* @__PURE__ */ _multipleOf(value, params));
	},
	step(value, params) {
		return this.check(/* @__PURE__ */ _multipleOf(value, params));
	},
	finite() {
		return this;
	}
}));
function number(params) {
	return /* @__PURE__ */ _number(ZodNumber, params);
}
var ZodNumberFormat = /*@__PURE__*/ $constructor("ZodNumberFormat", (inst, def) => {
	$ZodNumberFormat.init(inst, def);
	ZodNumber.init(inst, def);
});
function int(params) {
	return /* @__PURE__ */ _int(ZodNumberFormat, params);
}
var ZodBoolean = /*@__PURE__*/ $constructor("ZodBoolean", (inst, def) => {
	$ZodBoolean.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => booleanProcessor(inst, ctx, json, params);
});
function boolean(params) {
	return /* @__PURE__ */ _boolean(ZodBoolean, params);
}
var ZodUnknown = /*@__PURE__*/ $constructor("ZodUnknown", (inst, def) => {
	$ZodUnknown.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => void 0;
});
function unknown() {
	return /* @__PURE__ */ _unknown(ZodUnknown);
}
var ZodNever = /*@__PURE__*/ $constructor("ZodNever", (inst, def) => {
	$ZodNever.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => neverProcessor(inst, ctx, json, params);
});
function never(params) {
	return /* @__PURE__ */ _never(ZodNever, params);
}
var ZodArray = /*@__PURE__*/ $constructor("ZodArray", (inst, def) => {
	_ensureDefaultMemoizer();
	$ZodArray.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => arrayProcessor(inst, ctx, json, params);
	inst.element = def.element;
}, {
	min(n, params) {
		return this.check(/* @__PURE__ */ _minLength(n, params));
	},
	nonempty(params) {
		return this.check(/* @__PURE__ */ _minLength(1, params));
	},
	max(n, params) {
		return this.check(/* @__PURE__ */ _maxLength(n, params));
	},
	length(n, params) {
		return this.check(/* @__PURE__ */ _length(n, params));
	},
	unwrap() {
		return this.element;
	}
});
function array(element, params) {
	return /* @__PURE__ */ _array(ZodArray, element, params);
}
var ZodObject = /*@__PURE__*/ $constructor("ZodObject", (inst, def) => {
	_ensureDefaultMemoizer();
	$ZodObjectJIT.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => objectProcessor(inst, ctx, json, params);
	installLazyProp(inst, "shape", (self) => self._zod.def.shape, false);
}, {
	keyof() {
		return _enum(Object.keys(this._zod.def.shape));
	},
	catchall(catchall) {
		return this.clone(mergeDefs(this._zod.def, { catchall }));
	},
	passthrough() {
		return this.clone(mergeDefs(this._zod.def, { catchall: unknown() }));
	},
	loose() {
		return this.clone(mergeDefs(this._zod.def, { catchall: unknown() }));
	},
	strict() {
		return this.clone(mergeDefs(this._zod.def, { catchall: never() }));
	},
	strip() {
		return this.clone(mergeDefs(this._zod.def, { catchall: void 0 }));
	},
	extend(incoming) {
		return extend(this, incoming);
	},
	safeExtend(incoming) {
		return safeExtend(this, incoming);
	},
	merge(other) {
		return merge(this, other);
	},
	pick(mask) {
		return pick(this, mask);
	},
	omit(mask) {
		return omit(this, mask);
	},
	partial(...args) {
		return partial(ZodOptional, this, args[0]);
	},
	exactPartial(...args) {
		return partial(ZodExactOptional, this, args[0], "exactPartial");
	},
	required(...args) {
		return required(ZodNonOptional, this, args[0]);
	}
});
function object(shape, params) {
	return new ZodObject({
		type: "object",
		shape: shape ?? {},
		...normalizeParams(params)
	});
}
function looseObject(shape, params) {
	return new ZodObject({
		type: "object",
		shape,
		catchall: unknown(),
		...normalizeParams(params)
	});
}
var ZodUnion = /*@__PURE__*/ $constructor("ZodUnion", (inst, def) => {
	$ZodUnion.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => unionProcessor(inst, ctx, json, params);
	inst.options = def.options;
});
function union(options, params) {
	return new ZodUnion({
		type: "union",
		options,
		...normalizeParams(params)
	});
}
var ZodDiscriminatedUnion = /*@__PURE__*/ $constructor("ZodDiscriminatedUnion", (inst, def) => {
	ZodUnion.init(inst, def);
	$ZodDiscriminatedUnion.init(inst, def);
});
function discriminatedUnion(discriminator, options, params) {
	return new ZodDiscriminatedUnion({
		type: "union",
		options,
		discriminator,
		...normalizeParams(params)
	});
}
var ZodIntersection = /*@__PURE__*/ $constructor("ZodIntersection", (inst, def) => {
	$ZodIntersection.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => intersectionProcessor(inst, ctx, json, params);
});
function intersection(left, right) {
	return new ZodIntersection({
		type: "intersection",
		left,
		right
	});
}
var ZodRecord = /*@__PURE__*/ $constructor("ZodRecord", (inst, def) => {
	_ensureDefaultMemoizer();
	$ZodRecord.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => recordProcessor(inst, ctx, json, params);
	inst.keyType = def.keyType;
	inst.valueType = def.valueType;
});
function record(keyType, valueType, params) {
	if (!valueType || !valueType._zod) return new ZodRecord({
		type: "record",
		keyType: string(),
		valueType: keyType,
		...normalizeParams(valueType)
	});
	return new ZodRecord({
		type: "record",
		keyType,
		valueType,
		...normalizeParams(params)
	});
}
var ZodEnum = /*@__PURE__*/ $constructor("ZodEnum", (inst, def) => {
	$ZodEnum.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => enumProcessor(inst, ctx, json, params);
	inst.enum = def.entries;
	inst.options = [...inst._zod.values];
	const keys = new Set(Object.keys(def.entries));
	inst.extract = (values, params) => {
		const newEntries = {};
		for (const value of values) if (keys.has(value)) newEntries[value] = def.entries[value];
		else throw new Error(`Key ${value} not found in enum`);
		return new ZodEnum({
			...def,
			checks: [],
			...normalizeParams(params),
			entries: newEntries
		});
	};
	inst.exclude = (values, params) => {
		const newEntries = { ...def.entries };
		for (const value of values) if (keys.has(value)) delete newEntries[value];
		else throw new Error(`Key ${value} not found in enum`);
		return new ZodEnum({
			...def,
			checks: [],
			...normalizeParams(params),
			entries: newEntries
		});
	};
});
function _enum(values, params) {
	return new ZodEnum({
		type: "enum",
		entries: Array.isArray(values) ? Object.fromEntries(values.map((v) => [v, v])) : values,
		...normalizeParams(params)
	});
}
var ZodLiteral = /*@__PURE__*/ $constructor("ZodLiteral", (inst, def) => {
	$ZodLiteral.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => literalProcessor(inst, ctx, json, params);
	inst.values = new Set(def.values);
	Object.defineProperty(inst, "value", { get() {
		if (def.values.length > 1) throw new Error("This schema contains multiple valid literal values. Use `.values` instead.");
		return def.values[0];
	} });
});
function literal(value, params) {
	return new ZodLiteral({
		type: "literal",
		values: Array.isArray(value) ? value : [value],
		...normalizeParams(params)
	});
}
var ZodTransform = /*@__PURE__*/ $constructor("ZodTransform", (inst, def) => {
	_ensureDefaultMemoizer();
	$ZodTransform.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => transformProcessor(inst, ctx, json, params);
	inst._zod.parse = (payload, _ctx) => {
		if (_ctx.direction === "backward") throw new $ZodEncodeError(inst.constructor.name);
		payload.addIssue = (issue$1) => {
			if (typeof issue$1 === "string") payload.issues.push(issue(issue$1, payload.value, def));
			else {
				const _issue = issue$1;
				if (_issue.fatal) _issue.continue = false;
				_issue.code ?? (_issue.code = "custom");
				if (!("input" in _issue)) _issue.input = payload.value;
				_issue.inst ?? (_issue.inst = inst);
				payload.issues.push(issue(_issue));
			}
		};
		const output = def.transform(payload.value, payload);
		if (output instanceof Promise) return output.then((output) => {
			payload.value = output;
			return payload;
		});
		payload.value = output;
		return payload;
	};
});
function transform(fn) {
	return new ZodTransform({
		type: "transform",
		transform: fn
	});
}
var ZodOptional = /*@__PURE__*/ $constructor("ZodOptional", (inst, def) => {
	$ZodOptional.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => optionalProcessor(inst, ctx, json, params);
	inst.unwrap = () => inst._zod.def.innerType;
});
function optional(innerType) {
	return new ZodOptional({
		type: "optional",
		innerType
	});
}
var ZodExactOptional = /*@__PURE__*/ $constructor("ZodExactOptional", (inst, def) => {
	$ZodExactOptional.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => optionalProcessor(inst, ctx, json, params);
	inst.unwrap = () => inst._zod.def.innerType;
});
function exactOptional(innerType) {
	return new ZodExactOptional({
		type: "optional",
		innerType
	});
}
var ZodNullable = /*@__PURE__*/ $constructor("ZodNullable", (inst, def) => {
	$ZodNullable.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => nullableProcessor(inst, ctx, json, params);
	inst.unwrap = () => inst._zod.def.innerType;
});
function nullable$1(innerType) {
	return new ZodNullable({
		type: "nullable",
		innerType
	});
}
var ZodDefault = /*@__PURE__*/ $constructor("ZodDefault", (inst, def) => {
	$ZodDefault.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => defaultProcessor(inst, ctx, json, params);
	inst.unwrap = () => inst._zod.def.innerType;
	inst.removeDefault = inst.unwrap;
});
function _default(innerType, defaultValue) {
	return new ZodDefault({
		type: "default",
		innerType,
		get defaultValue() {
			return typeof defaultValue === "function" ? defaultValue() : shallowClone(defaultValue);
		}
	});
}
var ZodPrefault = /*@__PURE__*/ $constructor("ZodPrefault", (inst, def) => {
	$ZodPrefault.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => prefaultProcessor(inst, ctx, json, params);
	inst.unwrap = () => inst._zod.def.innerType;
});
function prefault(innerType, defaultValue) {
	return new ZodPrefault({
		type: "prefault",
		innerType,
		get defaultValue() {
			return typeof defaultValue === "function" ? defaultValue() : shallowClone(defaultValue);
		}
	});
}
var ZodNonOptional = /*@__PURE__*/ $constructor("ZodNonOptional", (inst, def) => {
	$ZodNonOptional.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => nonoptionalProcessor(inst, ctx, json, params);
	inst.unwrap = () => inst._zod.def.innerType;
});
function nonoptional(innerType, params) {
	return new ZodNonOptional({
		type: "nonoptional",
		innerType,
		...normalizeParams(params)
	});
}
var ZodCatch = /*@__PURE__*/ $constructor("ZodCatch", (inst, def) => {
	$ZodCatch.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => catchProcessor(inst, ctx, json, params);
	inst.unwrap = () => inst._zod.def.innerType;
	inst.removeCatch = inst.unwrap;
});
function _catch(innerType, catchValue) {
	return new ZodCatch({
		type: "catch",
		innerType,
		catchValue: typeof catchValue === "function" ? catchValue : constantCatch(catchValue)
	});
}
var ZodPipe = /*@__PURE__*/ $constructor("ZodPipe", (inst, def) => {
	$ZodPipe.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => pipeProcessor(inst, ctx, json, params);
	inst.in = def.in;
	inst.out = def.out;
});
function pipe(in_, out) {
	return new ZodPipe({
		type: "pipe",
		in: in_,
		out
	});
}
var ZodPreprocess = /*@__PURE__*/ $constructor("ZodPreprocess", (inst, def) => {
	ZodPipe.init(inst, def);
	$ZodPreprocess.init(inst, def);
});
var ZodReadonly = /*@__PURE__*/ $constructor("ZodReadonly", (inst, def) => {
	$ZodReadonly.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => readonlyProcessor(inst, ctx, json, params);
	inst.unwrap = () => inst._zod.def.innerType;
});
function readonly(innerType) {
	return new ZodReadonly({
		type: "readonly",
		innerType
	});
}
var ZodCustom = /*@__PURE__*/ $constructor("ZodCustom", (inst, def) => {
	$ZodCustom.init(inst, def);
	ZodType.init(inst, def);
	inst._zod.processJSONSchema = (ctx, json, params) => customProcessor(inst, ctx, json, params);
});
function refine(fn, _params = {}) {
	return /* @__PURE__ */ _refine(ZodCustom, fn, _params);
}
function superRefine(fn, params) {
	return /* @__PURE__ */ _superRefine(fn, params);
}
function preprocess(fn, schema) {
	return new ZodPreprocess({
		type: "pipe",
		in: transform(fn),
		out: schema
	});
}
// ../../node_modules/.pnpm/zod@4.6.7/node_modules/zod/v4/classic/iso.js
function datetime(params) {
	return /* @__PURE__ */ _isoDateTime(ZodISODateTime, params);
}
function date$1(params) {
	return /* @__PURE__ */ _isoDate(ZodISODate, params);
}
function time$1(params) {
	return /* @__PURE__ */ _isoTime(ZodISOTime, params);
}
// ../../packages/core/src/time/local-day.ts
var formatters = /* @__PURE__ */ new Map();
function formatterFor(timeZone) {
	let formatter = formatters.get(timeZone);
	if (!formatter) {
		formatter = new Intl.DateTimeFormat("en-US-u-ca-gregory-nu-latn", {
			timeZone,
			year: "numeric",
			month: "2-digit",
			day: "2-digit"
		});
		formatters.set(timeZone, formatter);
	}
	return formatter;
}
/** Hari lokal (di zona `timeZone`) tempat sebuah instan UTC jatuh. */
function toLocalDay(instant, timeZone) {
	const date = typeof instant === "string" ? new Date(instant) : instant;
	if (Number.isNaN(date.getTime())) throw new RangeError("Invalid instant");
	let year = "";
	let month = "";
	let day = "";
	for (const part of formatterFor(timeZone).formatToParts(date)) if (part.type === "year") year = part.value;
	else if (part.type === "month") month = part.value;
	else if (part.type === "day") day = part.value;
	return `${year.padStart(4, "0")}-${month}-${day}`;
}
// ../../packages/core/src/time/zoned.ts
var MINUTE = 6e4;
var DAY = 1440 * MINUTE;
var partFormatters = /* @__PURE__ */ new Map();
function partsFormatter(timeZone) {
	let formatter = partFormatters.get(timeZone);
	if (!formatter) {
		formatter = new Intl.DateTimeFormat("en-US", {
			timeZone,
			hourCycle: "h23",
			year: "numeric",
			month: "2-digit",
			day: "2-digit",
			hour: "2-digit",
			minute: "2-digit",
			second: "2-digit"
		});
		partFormatters.set(timeZone, formatter);
	}
	return formatter;
}
/** Jam dinding di `timeZone` untuk sebuah instan, dibaca sebagai milidetik "seolah UTC". */
function wallClockMs(instant, timeZone) {
	const parts = {};
	for (const p of partsFormatter(timeZone).formatToParts(instant)) if (p.type !== "literal") parts[p.type] = Number(p.value);
	return Date.UTC(parts.year ?? 0, (parts.month ?? 1) - 1, parts.day ?? 1, parts.hour ?? 0, parts.minute ?? 0, parts.second ?? 0);
}
/** Selisih zona terhadap UTC (menit) pada instan tertentu; WIB = 420. */
function timeZoneOffsetMinutes(instant, timeZone) {
	const ms = Math.floor(instant.getTime() / 1e3) * 1e3;
	return Math.round((wallClockMs(new Date(ms), timeZone) - ms) / MINUTE);
}
/** `HH:MM` atau `HH:MM:SS` → menit sejak tengah malam (detik dibulatkan ke bawah). */
function parseClock(clock) {
	const match = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/.exec(clock);
	if (!match) throw new RangeError(`Invalid clock: ${clock}`);
	return Number(match[1]) * 60 + Number(match[2]);
}
function clockSeconds(clock) {
	parseClock(clock);
	const [h = 0, m = 0, s = 0] = clock.split(":").map(Number);
	return h * 3600 + m * 60 + s;
}
function dayMs(day) {
	const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
	if (!match) throw new RangeError(`Invalid day: ${day}`);
	return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}
function msToDay(ms) {
	return new Date(ms).toISOString().slice(0, 10);
}
/**
* Instan UTC untuk jam dinding `clock` pada hari lokal `day` di `timeZone`.
* Jam yang tidak ada (lompatan DST) digeser maju; jam ganda memakai kejadian pertama.
*/
function zonedDateTimeToInstant(day, clock, timeZone) {
	const wall = dayMs(day) + clockSeconds(clock) * 1e3;
	const offset1 = timeZoneOffsetMinutes(new Date(wall), timeZone) * MINUTE;
	const guess = wall - offset1;
	const offset2 = timeZoneOffsetMinutes(new Date(guess), timeZone) * MINUTE;
	if (offset1 === offset2) {
		const earlier = wall - timeZoneOffsetMinutes(/* @__PURE__ */ new Date(guess - 180 * MINUTE), timeZone) * MINUTE;
		if (earlier < guess && wallClockMs(new Date(earlier), timeZone) === wall) return new Date(earlier);
		return new Date(guess);
	}
	const candidate = wall - offset2;
	if (wallClockMs(new Date(candidate), timeZone) === wall) return new Date(candidate);
	return new Date(wall - Math.min(offset1, offset2));
}
/** Hari lokal dan menit sejak tengah malam lokal untuk sebuah instan. */
function localTimeOf(instant, timeZone) {
	const wall = wallClockMs(instant, timeZone);
	const day = msToDay(wall);
	return {
		day,
		minutes: Math.floor((wall - dayMs(day)) / MINUTE)
	};
}
function addDays(day, days) {
	return msToDay(dayMs(day) + days * DAY);
}
/** 0 = Minggu … 6 = Sabtu. */
function dayOfWeek(day) {
	return new Date(dayMs(day)).getUTCDay();
}
// ../../packages/core/src/productivity/session.ts
var ms = (value) => typeof value === "string" ? Date.parse(value) : value.getTime();
var seconds = (fromMs, toMs) => Math.max(0, Math.floor((toMs - fromMs) / 1e3));
/** Durasi kotor (detik) sampai `ended_at`, atau sampai `now` bila masih berjalan. */
function elapsedSeconds(session, now) {
	return seconds(ms(session.started_at), ms(session.ended_at ?? now));
}
/** `active = durasi − jeda − idle yang dibuang` (idle yang dipilih "tetap hitung" tidak dikurangi). */
function activeSeconds(session, now) {
	const discardedIdle = Math.max(0, session.idle_seconds - session.idle_kept_seconds);
	return Math.max(0, elapsedSeconds(session, now) - session.paused_seconds - discardedIdle);
}
// ../../packages/core/src/productivity/aggregate.ts
/** Hari lokal "produktif" sebuah instan, memakai batas hari pengguna. */
function productiveDay(instant, options) {
	const { day, minutes } = localTimeOf(new Date(instant), options.timeZone);
	return minutes < parseClock(options.dayStart) ? addDays(day, -1) : day;
}
/** Senin dari minggu yang memuat `day`. */
function weekStart(day) {
	return addDays(day, -((dayOfWeek(day) + 6) % 7));
}
function emptyDay(day) {
	return {
		day,
		seconds: 0,
		weightedSeconds: 0,
		manualSeconds: 0,
		manualWeightedSeconds: 0,
		elapsedSeconds: 0,
		sessions: 0,
		byType: {}
	};
}
function countable(session, now) {
	return session.deleted_at === null && (session.ended_at !== null || now !== void 0);
}
function sessionActive(session, now) {
	if (session.ended_at !== null && session.active_seconds !== null) return session.active_seconds;
	return activeSeconds(session, now);
}
/**
* Total per hari lokal. Sesi berjalan hanya ikut bila `now` diberikan (cincin target yang hidup).
*/
function dailyTotals(sessions, types, options) {
	const typeById = new Map(types.map((t) => [t.id, t]));
	const totals = /* @__PURE__ */ new Map();
	for (const session of sessions) {
		if (!countable(session, options.now)) continue;
		const now = options.now ?? session.started_at;
		const day = productiveDay(session.started_at, options);
		const total = totals.get(day) ?? emptyDay(day);
		totals.set(day, total);
		const active = sessionActive(session, now);
		total.sessions += 1;
		total.byType[session.activity_type_id] = (total.byType[session.activity_type_id] ?? 0) + active;
		const type = typeById.get(session.activity_type_id);
		if (!type?.is_productive) continue;
		total.seconds += active;
		total.weightedSeconds += active * type.weight;
		total.elapsedSeconds += elapsedSeconds(session, now);
		if (session.source === "manual") {
			total.manualSeconds += active;
			total.manualWeightedSeconds += active * type.weight;
		}
	}
	return totals;
}
function metTarget(total, targetMinutes) {
	return total !== void 0 && total.weightedSeconds >= targetMinutes * 60;
}
/**
* Streak = hari berturut-turut target harian (menit berbobot) tercapai. Hari ini yang belum
* tercapai tidak memutus streak: hitungan mulai dari kemarin.
*/
function streak(totals, today, targetMinutes) {
	if (targetMinutes <= 0) return {
		current: 0,
		best: 0,
		todayMet: false
	};
	const todayMet = metTarget(totals.get(today), targetMinutes);
	let current = 0;
	for (let day = todayMet ? today : addDays(today, -1); metTarget(totals.get(day), targetMinutes); day = addDays(day, -1)) current += 1;
	const metDays = [...totals.values()].filter((t) => t.day <= today && metTarget(t, targetMinutes)).map((t) => t.day).sort();
	let best = 0;
	let run = 0;
	let previous = null;
	for (const day of metDays) {
		run = previous !== null && addDays(previous, 1) === day ? run + 1 : 1;
		best = Math.max(best, run);
		previous = day;
	}
	return {
		current,
		best,
		todayMet
	};
}
var HOUR_MS = 36e5;
/**
* Distribusi detik aktif produktif per jam lokal (0–23). Sesi yang melintasi jam dibagi
* proporsional; jeda/idle diratakan karena waktunya tidak disimpan per jam.
*/
function hourlyDistribution(sessions, types, options) {
	const productive = new Set(types.filter((t) => t.is_productive).map((t) => t.id));
	const bins = Array.from({ length: 24 }, () => 0);
	for (const session of sessions) {
		if (session.ended_at === null || session.deleted_at !== null) continue;
		if (!productive.has(session.activity_type_id)) continue;
		const start = Date.parse(session.started_at);
		const end = Date.parse(session.ended_at);
		if (end <= start) continue;
		const ratio = sessionActive(session, session.ended_at) / ((end - start) / 1e3);
		for (let cursor = start; cursor < end;) {
			const offset = timeZoneOffsetMinutes(new Date(cursor), options.timeZone) * 6e4;
			const local = cursor + offset;
			const next = Math.min(end, (Math.floor(local / HOUR_MS) + 1) * HOUR_MS - offset);
			const hour = Math.floor(local / HOUR_MS) % 24;
			bins[hour] = (bins[hour] ?? 0) + (next - cursor) / 1e3 * ratio;
			cursor = next;
		}
	}
	return bins.map((s) => Math.round(s));
}
// ../../packages/core/src/schemas/settings.ts
/**
* Bentuk JSON kolom `user_settings.*` (02-database §5).
* Setiap field punya default, sehingga baris baru berisi `{}` langsung menjadi pengaturan lengkap.
* `.prefault({})` (bukan `.default`) supaya objek kosong tetap di-parse dan default di dalamnya terisi.
*/
var minutes$1 = (max = 1440) => number().int().min(0).max(max);
var clock$1 = string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Format jam HH:MM");
var prayerNameSchema = _enum([
	"subuh",
	"dzuhur",
	"ashar",
	"maghrib",
	"isya"
]);
var guardModeSchema = _enum([
	"none",
	"focus",
	"strict"
]);
var scheduleSettingsSchema = object({
	prayer: object({
		enabled: boolean().default(true),
		method: literal("kemenag").default("kemenag"),
		ihtiyatMinutes: number().int().min(0).max(10).default(2),
		adjustments: object({
			subuh: number().int().min(-30).max(30).default(0),
			dzuhur: number().int().min(-30).max(30).default(0),
			ashar: number().int().min(-30).max(30).default(0),
			maghrib: number().int().min(-30).max(30).default(0),
			isya: number().int().min(-30).max(30).default(0)
		}).prefault({}),
		durationMinutes: minutes$1(120).default(15),
		enabledPrayers: array(prayerNameSchema).default([
			"subuh",
			"dzuhur",
			"ashar",
			"maghrib",
			"isya"
		]),
		reminderOffsets: array(minutes$1(240)).default([10, 0]),
		guardMode: guardModeSchema.default("focus"),
		adhanSound: string().min(1).default("builtin:adzan_1")
	}).prefault({}),
	sleep: object({
		targetMinutes: minutes$1().default(480),
		minHealthyMinutes: minutes$1().default(420),
		windDownMinutes: minutes$1(240).default(30)
	}).prefault({}),
	defaultReminderOffsets: array(minutes$1(10080)).default([10]),
	conflictLookaheadDays: number().int().min(1).max(365).default(90),
	notificationHorizonDays: number().int().min(1).max(60).default(14)
}).prefault({});
/** Suara HP saat jadwal berlangsung (About #167). */
var quietModeSchema = _enum(["vibrate", "silent"]);
var autoSilenceSchema = object({
	/** Mati sampai pengguna memberi izin Jangan Ganggu. */
	enabled: boolean().default(false),
	categories: record(string(), quietModeSchema).default({
		kuliah: "silent",
		kerja: "vibrate",
		sholat: "silent",
		tidur: "silent"
	}),
	/**
	* Pilihan per jadwal (id event). Disimpan di sini, bukan kolom baru di `events`, supaya jadwal
	* tetap bisa disimpan ke server yang belum menerima migration.
	*/
	events: record(string(), _enum([
		"normal",
		"vibrate",
		"silent"
	])).default({}),
	allowStarredCalls: boolean().default(true),
	allowRepeatCallers: boolean().default(true)
}).prefault({});
var guardSettingsSchema = object({
	enabled: boolean().default(true),
	baseDailyMinutes: minutes$1().default(60),
	minDailyMinutes: minutes$1().default(0),
	maxDailyMinutes: minutes$1().default(180),
	adaptiveWeekly: boolean().default(true),
	earn: object({
		blockMinutes: minutes$1().default(30),
		rewardMinutes: minutes$1().default(10),
		maxPerDay: minutes$1().default(60),
		manualCountCapMinutes: minutes$1().default(120)
	}).prefault({}),
	bonus: object({
		wakeOnTime: minutes$1().default(5),
		sleepOnTime: minutes$1().default(10),
		streakPercent: number().int().min(0).max(100).default(10)
	}).prefault({}),
	penalty: object({
		sleepViolationMultiplier: number().min(0).max(10).default(2),
		missedHardEvent: minutes$1().default(10),
		emergencyMultiplier: number().min(0).max(10).default(2),
		guardOff: minutes$1().default(30)
	}).prefault({}),
	lazyLock: object({
		enabled: boolean().default(true),
		checkTime: clock$1.default("20:00"),
		minProgressPercent: number().int().min(0).max(100).default(30),
		unlockSessionMinutes: minutes$1(240).default(25)
	}).prefault({}),
	emergency: object({
		enabled: boolean().default(true),
		grantMinutes: minutes$1(60).default(5),
		maxPerDay: number().int().min(0).max(10).default(2),
		waitSeconds: number().int().min(0).max(600).default(30)
	}).prefault({}),
	warnBeforeMinutes: array(minutes$1(60)).default([5, 1]),
	rollover: object({
		enabled: boolean().default(false),
		maxMinutes: minutes$1().default(30)
	}).prefault({}),
	autoSilence: autoSilenceSchema,
	alwaysAllowed: array(string().min(1)).default([...["com.android.dialer", "com.google.android.apps.maps"]]),
	/** Nama aplikasi di `alwaysAllowed`, supaya perangkat lain tidak menampilkan id paketnya. */
	allowedNames: record(string(), string()).default({})
}).prefault({});
var productivitySettingsSchema = object({
	dailyTargetMinutes: minutes$1().default(180),
	pomodoro: object({
		focus: number().int().min(1).max(180).default(25),
		shortBreak: number().int().min(1).max(60).default(5),
		longBreak: number().int().min(1).max(120).default(15),
		every: number().int().min(1).max(12).default(4)
	}).prefault({}),
	focusLockDuringSession: boolean().default(true),
	idleAutoPauseMinutes: minutes$1(120).default(5),
	maxSessionHours: number().int().min(1).max(24).default(4),
	/** Slug activity_type untuk sesi Workspace; null = tidak dihitung. */
	workspaceCountsAs: string().nullable().default(null),
	readerIdlePauseMinutes: minutes$1(120).default(3),
	prayerCheckins: boolean().default(true)
}).prefault({});
/**
* Tantangan alarm. Pose, dance, dan cari benda dihapus 2026-12-21 (About #132): data lama yang
* masih memuatnya tidak ditolak, entrinya dibuang lewat {@link isKnownChallengeType}.
*/
var challengeTypeSchema = _enum(["face", "math"]);
function isKnownChallengeType(value) {
	return challengeTypeSchema.safeParse(value).success;
}
var wakeupSettingsSchema = object({
	defaultChallenges: preprocess((v) => Array.isArray(v) ? v.filter(isKnownChallengeType) : v, array(challengeTypeSchema)).default(["face", "math"]),
	headphoneVolumeCapPercent: number().int().min(10).max(100).default(40),
	morningScreen: boolean().default(true),
	/** Mode Sakit (08 §4): sampai kapan tantangan kamera diganti matematika; null = mati. */
	sickModeUntil: datetime({ offset: true }).nullable().catch(null).default(null),
	/** Semua alarm dibungkam (About #167); `until: null` = sampai dinyalakan lagi. */
	alarmMute: object({
		until: datetime({ offset: true }).nullable(),
		mode: quietModeSchema
	}).nullable().catch(null).default(null),
	/**
	* Alarm rapat tim: id rapat → menit sebelum mulai (About #180). Di sini, bukan di baris
	* rapatnya, karena pilihan ini pribadi dan tidak boleh terlihat tim.
	*/
	meetingAlarms: record(string(), minutes$1(120)).catch({}).default({})
}).prefault({});
var coachSettingsSchema = object({
	enabled: boolean().default(false),
	shareAppNames: boolean().default(false),
	/** Opt-in terpisah (12 §7): persen terpakai per pos Keuangan ikut dikirim. */
	includeFinance: boolean().default(false),
	/** ISO: 1 = Senin … 7 = Minggu */
	weeklyDay: number().int().min(1).max(7).default(7),
	weeklyTime: clock$1.default("19:00")
}).prefault({});
/** Asisten AI (13). Mati sampai pengguna menyetujui layar penjelasannya. */
var assistantSettingsSchema = object({
	enabled: boolean().catch(false).default(false),
	/**
	* Setuju nama kolom papannya ikut dikirim, supaya tugas, jadwal, dan alarm bisa dicatat.
	* `null` = belum ditanya; `false` = tetap untuk uang saja.
	*/
	plans: boolean().nullable().catch(null).default(null),
	/** Setuju isinya juga dikirim ke Google Gemini. Yang setuju sebelum itu tetap `false`. */
	google: boolean().catch(false).default(false)
}).prefault({});
var financeSettingsSchema = object({
	enabled: boolean().catch(false).default(false),
	currency: literal("IDR").catch("IDR").default("IDR"),
	payday: number().int().min(1).max(31).catch(25).default(25),
	incomeType: _enum(["fixed", "irregular"]).catch("fixed").default("fixed"),
	coverDays: union([
		7,
		14,
		30
	].map((n) => literal(n))).catch(30).default(30),
	/** Pos "Simpanan bulan sepi". */
	bufferPocketId: string().nullable().catch(null).default(null),
	salaryAmount: number().int().positive().nullable().catch(null).default(null),
	eveningReminder: object({
		enabled: boolean().default(false),
		time: clock$1.default("21:00")
	}).catch({
		enabled: false,
		time: "21:00"
	}).prefault({}),
	paydayReminder: boolean().catch(true).default(true),
	billReminders: boolean().catch(true).default(true),
	dailyRoundTo: union([
		100,
		500,
		1e3
	].map((n) => literal(n))).catch(500).default(500)
}).prefault({});
var READER_FONT_SIZE = {
	min: 80,
	max: 200,
	step: 10
};
var READER_LINE_HEIGHT = {
	min: 1.2,
	max: 2.2
};
/** Nilai bawaan pengaturan baca; juga dipakai saat nilai tersimpan rusak. */
var READER_DEFAULTS = {
	fontSize: 100,
	fontFamily: "publisher",
	lineHeight: 1.5,
	margin: "normal",
	theme: "auto",
	flow: "paginated"
};
/**
* Pengaturan baca EPUB (07 §3.2). Ikut tersinkron antarperangkat, jadi setiap field memakai
* `.catch`: nilai rusak/asing kembali ke default tanpa membatalkan seluruh `ui` (yang juga
* membawa label highlight).
*/
var readerSettingsSchema = object({
	/** Persen dari ukuran huruf buku. */
	fontSize: number().int().min(READER_FONT_SIZE.min).max(READER_FONT_SIZE.max).default(READER_DEFAULTS.fontSize).catch(READER_DEFAULTS.fontSize),
	/** `publisher` = font bawaan buku. */
	fontFamily: _enum([
		"publisher",
		"serif",
		"sans"
	]).default(READER_DEFAULTS.fontFamily).catch(READER_DEFAULTS.fontFamily),
	lineHeight: number().min(READER_LINE_HEIGHT.min).max(READER_LINE_HEIGHT.max).default(READER_DEFAULTS.lineHeight).catch(READER_DEFAULTS.lineHeight),
	margin: _enum([
		"narrow",
		"normal",
		"wide"
	]).default(READER_DEFAULTS.margin).catch(READER_DEFAULTS.margin),
	/** `auto` = ikut tema aplikasi, sampai pembaca memilih sendiri. */
	theme: _enum([
		"auto",
		"light",
		"sepia",
		"dark"
	]).default(READER_DEFAULTS.theme).catch(READER_DEFAULTS.theme),
	/** Mode halaman (kolom) atau gulir. */
	flow: _enum(["paginated", "scrolled"]).default(READER_DEFAULTS.flow).catch(READER_DEFAULTS.flow)
}).prefault({}).catch(() => ({ ...READER_DEFAULTS }));
var userSettingsSchema = object({
	schedule: scheduleSettingsSchema,
	guard: guardSettingsSchema,
	productivity: productivitySettingsSchema,
	wakeup: wakeupSettingsSchema,
	coach: coachSettingsSchema,
	ui: object({
		/** Label per warna highlight (dibawa dari Insbook, dulu di localStorage). */
		highlightLabels: record(string(), string().max(40)).default({}),
		reader: readerSettingsSchema,
		/** Urutan & visibilitas kartu Hari Ini (09 §4); kosong = urutan bawaan. */
		todayCards: array(string()).default([]),
		/** Petunjuk di Hari Ini yang sudah ditutup pengguna. */
		gettingStartedDismissed: boolean().default(false),
		prayerHintDismissed: boolean().default(false),
		/** Draf onboarding: jam tidur/bangun sebelum event `sleep` dibuat di Fase 3. */
		onboardingDraft: object({
			sleepTime: clock$1.optional(),
			wakeTime: clock$1.optional()
		}).default({})
	}).prefault({}),
	finance: financeSettingsSchema,
	assistant: assistantSettingsSchema
});
// ../../packages/core/src/schemas/tables.ts
/**
* Skema baris untuk tabel yang disinkronkan (sumber: supabase/migrations, 02-database §6).
* Dipakai untuk memvalidasi data dari Supabase dan Dexie sebelum masuk ke aplikasi.
* Enum mengikuti `check (... in (...))` di SQL persis.
*/
var uuid = uuid$1();
var timestamp$1 = datetime({ offset: true });
var date = date$1();
var time = time$1();
var json = record(string(), unknown());
var nullable = (schema) => schema.nullable();
/** Kolom sinkronisasi standar (01-arsitektur §4.2). */
var owned = {
	id: uuid,
	user_id: uuid,
	created_at: timestamp$1,
	updated_at: timestamp$1
};
var syncable = {
	...owned,
	deleted_at: nullable(timestamp$1)
};
/** Motif sampul profil dan buku sendiri. */
var COVERS = [
	"charcoal",
	"paper",
	"sky",
	"slate"
];
var profilesRowSchema = object({
	id: uuid,
	display_name: nullable(string().max(60)),
	avatar_path: nullable(string()),
	headline: nullable(string().max(60)).default(null),
	bio: nullable(string().max(240)).default(null),
	cover: _enum(COVERS).default("charcoal"),
	show_stats: boolean().default(false),
	timezone: string().min(1),
	locale: _enum(["id", "en"]),
	day_start_time: time,
	latitude: nullable(number().min(-90).max(90)),
	longitude: nullable(number().min(-180).max(180)),
	city: nullable(string()),
	onboarding_completed: boolean(),
	created_at: timestamp$1,
	updated_at: timestamp$1
});
var userSettingsRowSchema = object({
	user_id: uuid,
	schedule: json,
	guard: json,
	productivity: json,
	wakeup: json,
	coach: json,
	ui: json,
	finance: json.default({}),
	assistant: json.default({}),
	created_at: timestamp$1,
	updated_at: timestamp$1
});
var devicePlatformSchema = _enum([
	"android",
	"windows",
	"web"
]);
var devicesRowSchema = object({
	...syncable,
	platform: devicePlatformSchema,
	name: string().min(1),
	app_version: nullable(string()),
	os_version: nullable(string()),
	capabilities: json,
	last_seen_at: nullable(timestamp$1)
});
var eventsRowSchema = object({
	...syncable,
	kind: _enum([
		"routine",
		"recurring",
		"step",
		"once",
		"sleep"
	]),
	title: string().min(1).max(120),
	description: nullable(string()),
	category: string().min(1),
	color: nullable(string()),
	icon: nullable(string()),
	timezone: string().min(1),
	start_date: date,
	start_time: nullable(time),
	duration_minutes: number().int().min(1).max(1440),
	all_day: boolean(),
	rrule: nullable(string()),
	until_date: nullable(date),
	anchor_event_id: nullable(uuid),
	anchor_offset_minutes: nullable(number().int()),
	chain_order: nullable(number().int()),
	priority: number().int().min(1).max(3),
	guard_mode: guardModeSchema,
	reminder_offsets: array(number().int()),
	location: nullable(string()),
	is_active: boolean()
});
var eventExceptionsRowSchema = object({
	...syncable,
	event_id: uuid,
	occurrence_date: date,
	action: _enum(["skip", "reschedule"]),
	new_start_time: nullable(time),
	new_duration_minutes: nullable(number().int().min(1).max(1440)),
	note: nullable(string())
});
var checkinsRowSchema = object({
	...syncable,
	source: _enum([
		"event",
		"prayer",
		"sleep",
		"wake"
	]),
	event_id: nullable(uuid),
	prayer: nullable(prayerNameSchema),
	occurrence_date: date,
	status: _enum([
		"done",
		"late",
		"missed",
		"skipped"
	]),
	checked_at: timestamp$1,
	note: nullable(string())
});
var activityTypesRowSchema = object({
	...syncable,
	slug: string().regex(/^[a-z0-9-]{2,40}$/),
	name: string().min(1),
	icon: nullable(string()),
	color: nullable(string()),
	is_productive: boolean(),
	weight: number().min(0).max(2),
	position: number().int()
});
var goalsRowSchema = object({
	...syncable,
	activity_type_id: nullable(uuid),
	period: _enum(["daily", "weekly"]),
	target_minutes: number().int().min(5).max(10080),
	is_active: boolean()
});
var spaceRoleSchema = _enum([
	"owner",
	"admin",
	"editor",
	"viewer"
]);
var spacesRowSchema = object({
	...syncable,
	kind: _enum(["personal", "team"]),
	name: string().min(1).max(60),
	color: nullable(string()),
	settings: json
});
var spaceMembersRowSchema = object({
	...syncable,
	space_id: uuid,
	role: spaceRoleSchema,
	consented_at: nullable(timestamp$1),
	joined_at: timestamp$1
});
/** Kolom isi ruang: `user_id` = pembuat baris, `space_id` = ruangnya (About #72). */
var inSpace = {
	...syncable,
	space_id: uuid
};
/** Komentar kartu (5B). `user_id` = penulis; `mentions` = anggota yang disebut. */
var cardCommentsRowSchema = object({
	...syncable,
	space_id: uuid,
	card_id: uuid,
	body: string().min(1).max(4e3),
	mentions: array(uuid)
});
/** Lampiran tugas (About #249): berkas di bucket `card-files`, atau tautan. */
var cardAttachmentsRowSchema = object({
	...inSpace,
	card_id: uuid,
	name: string().min(1).max(200),
	url: string().max(2e3).regex(/^https?:\/\/\S+$/i).nullable(),
	file_path: string().max(300).nullable(),
	mime_type: string().max(150).nullable(),
	size_bytes: int().nonnegative().nullable()
});
/** Rapat tim (About #180). `user_id` = pembuat; waktunya jam dinding di `timezone`. */
var spaceMeetingsRowSchema = object({
	...inSpace,
	title: string().min(1).max(120),
	timezone: string().min(1),
	start_date: date,
	start_time: time,
	duration_minutes: number().int().min(1).max(1440),
	rrule: nullable(string()),
	until_date: nullable(date),
	location: nullable(string()),
	link: nullable(string())
});
/** Buku sendiri (About #182). */
var notebooksRowSchema = object({
	...inSpace,
	title: string().min(1).max(120),
	template: _enum([
		"lecture",
		"prd",
		"meeting",
		"blank"
	]),
	cover: _enum(COVERS),
	linked_event_id: nullable(uuid),
	linked_meeting_id: nullable(uuid)
});
/** Satu kotak di halaman; `v` = berapa kali tiap perangkat mengubahnya. */
var pageBoxSchema = looseObject({
	id: string().min(1),
	v: record(string(), number()),
	deleted: boolean().optional(),
	text: string().optional(),
	x: number().optional(),
	y: number().optional()
});
var notebookPagesRowSchema = object({
	...inSpace,
	notebook_id: uuid,
	chapter: nullable(string()),
	title: nullable(string()),
	position: number(),
	content: object({ boxes: record(string(), pageBoxSchema) }),
	plain_text: string()
});
var meetingAnswerSchema = _enum([
	"yes",
	"maybe",
	"no"
]);
/** Jawaban satu anggota, berlaku untuk seluruh pengulangan rapatnya. */
var spaceMeetingRepliesRowSchema = object({
	...inSpace,
	meeting_id: uuid,
	answer: meetingAnswerSchema
});
var spaceActivityKindSchema = _enum([
	"card_created",
	"card_moved",
	"card_completed",
	"card_assigned",
	"comment_added",
	"member_joined",
	"member_left",
	"member_removed",
	"member_role_changed",
	"session_started",
	"session_finished",
	"idle_discarded",
	"idle_kept"
]);
/** Riwayat ruang tim (5B): hanya ditambah, ditulis trigger server. `user_id` = pelaku. */
var spaceActivityRowSchema = object({
	id: uuid,
	space_id: uuid,
	user_id: nullable(uuid),
	kind: spaceActivityKindSchema,
	ref_table: string(),
	ref_id: nullable(uuid),
	payload: json,
	created_at: timestamp$1,
	updated_at: timestamp$1
});
var boardsRowSchema = object({
	...inSpace,
	title: string().min(1).max(80),
	description: nullable(string()),
	color: nullable(string()),
	position: number(),
	is_archived: boolean()
});
var boardColumnsRowSchema = object({
	...inSpace,
	board_id: uuid,
	title: string().min(1).max(60),
	position: number(),
	wip_limit: nullable(number().int().positive()),
	is_done_column: boolean()
});
object({
	id: string().min(1),
	text: string().max(200),
	done: boolean(),
	/** Baris ini judul: butir sesudahnya milik checklist itu (About #250). */
	title: literal(true).optional()
}).refine((row) => row.title === true || row.text.length > 0);
var cardsRowSchema = object({
	...inSpace,
	board_id: uuid,
	column_id: uuid,
	title: string().min(1).max(200),
	description: nullable(string()),
	activity_type_id: nullable(uuid),
	priority: number().int().min(1).max(3),
	labels: array(string()),
	checklist: array(unknown()),
	due_at: nullable(timestamp$1),
	estimate_minutes: nullable(number().int().positive()),
	position: number(),
	completed_at: nullable(timestamp$1),
	linked_whiteboard_id: nullable(uuid),
	linked_whiteboard_frame_id: nullable(uuid).default(null),
	linked_book_id: nullable(uuid),
	assignee_id: nullable(uuid)
});
var activitySessionsRowSchema = object({
	...inSpace,
	device_id: nullable(uuid),
	activity_type_id: uuid,
	card_id: nullable(uuid),
	book_id: nullable(uuid),
	whiteboard_id: nullable(uuid),
	source: _enum([
		"timer",
		"pomodoro",
		"manual",
		"reader",
		"workspace",
		"auto"
	]),
	started_at: timestamp$1,
	ended_at: nullable(timestamp$1),
	paused_seconds: number().int().min(0),
	active_seconds: nullable(number().int().min(0)),
	note: nullable(string()),
	focus_rating: nullable(number().int().min(1).max(5)),
	idle_seconds: number().int().min(0),
	idle_kept_seconds: number().int().min(0)
});
var booksRowSchema = object({
	...syncable,
	title: string().min(1),
	author: nullable(string()),
	language: string().min(1),
	format: _enum([
		"epub",
		"pdf",
		"txt",
		"md"
	]),
	/** Buku pengguna selalu berasal dari katalog admin (About #62). */
	source: literal("catalog"),
	catalog_id: uuid,
	/** Disalin dari katalog supaya buku tetap bisa dibuka offline. */
	file_path: string().startsWith("catalog/"),
	cover_path: nullable(string().startsWith("catalog/")),
	file_size_bytes: nullable(number().int().min(0)),
	total_pages: nullable(number().int().positive())
});
var readingProgressRowSchema = object({
	...syncable,
	book_id: uuid,
	/** Perangkat yang terakhir menulis progres (tawaran "lanjutkan dari…", 07 §3.3). */
	device_id: nullable(uuid),
	location: nullable(string()),
	percent: number().min(0).max(100),
	last_read_at: nullable(timestamp$1),
	finished_at: nullable(timestamp$1)
});
var bookAnnotationsRowSchema = object({
	...syncable,
	book_id: uuid,
	kind: _enum([
		"bookmark",
		"highlight",
		"note"
	]),
	location: string(),
	excerpt: nullable(string()),
	note: nullable(string()),
	color: nullable(string())
});
var whiteboardsRowSchema = object({
	...inSpace,
	title: string(),
	scene: json,
	scene_path: nullable(string()),
	thumbnail_path: nullable(string()),
	template: nullable(string()),
	version: number().int().min(1),
	is_pinned: boolean(),
	lock_user_id: nullable(uuid),
	lock_expires_at: nullable(timestamp$1)
});
var whiteboardFilesRowSchema = object({
	...inSpace,
	whiteboard_id: uuid,
	excalidraw_file_id: string().min(1),
	storage_path: string().min(1),
	mime_type: string().min(1),
	size_bytes: nullable(number().int().min(0))
});
/** Bingkai papan tulis yang tampil sebagai sampul kartu; gambarnya di bucket whiteboard-files. */
var whiteboardFramesRowSchema = object({
	...inSpace,
	whiteboard_id: uuid,
	element_id: string().min(1).max(100),
	name: string().max(200),
	width: number().int().min(0),
	height: number().int().min(0),
	image_path: nullable(string()),
	image_dark_path: nullable(string()),
	content_hash: string(),
	scene_version: number().int().min(0),
	removed_at: nullable(timestamp$1)
});
/** Potongan rancangan milik sendiri; `content` = SavedDesign (workspace/saved.ts). */
var designComponentsRowSchema = object({
	...syncable,
	name: string().min(1),
	content: json
});
var guardAppsRowSchema = object({
	...syncable,
	device_id: uuid,
	app_id: string().min(1),
	display_name: string().min(1),
	category: _enum([
		"game",
		"social",
		"video",
		"chat",
		"browser",
		"other"
	]),
	is_limited: boolean(),
	daily_cap_minutes: nullable(number().int().min(0).max(1440))
});
/** Tabel log: hanya ditambah, tanpa deleted_at. */
var appUsageDailyRowSchema = object({
	...owned,
	device_id: uuid,
	usage_date: date,
	app_id: string().min(1),
	foreground_seconds: number().int().min(0).max(86400),
	launches: number().int().min(0),
	blocked_count: number().int().min(0),
	is_limited: boolean()
});
var quotaReasonSchema = _enum([
	"base",
	"earned_productive",
	"bonus_wake",
	"bonus_sleep",
	"bonus_streak",
	"penalty_overuse",
	"penalty_sleep_violation",
	"penalty_missed_event",
	"penalty_guard_off",
	"emergency_unlock",
	"coach_adjust",
	"manual_adjust",
	"rollover"
]);
var quotaLedgerRowSchema = object({
	...syncable,
	ledger_date: date,
	delta_minutes: number().int().min(-1440).max(1440),
	reason: quotaReasonSchema,
	ref_table: nullable(string()),
	ref_id: nullable(uuid),
	note: nullable(string()),
	created_by: _enum([
		"engine",
		"user",
		"coach"
	])
});
var guardEventsRowSchema = object({
	...owned,
	device_id: uuid,
	occurred_at: timestamp$1,
	kind: _enum([
		"blocked",
		"warning",
		"emergency_unlock",
		"quota_exhausted",
		"lazy_lock",
		"permission_revoked",
		"service_stopped",
		"service_started"
	]),
	app_id: nullable(string()),
	details: json
});
/** Rupiah bulat. */
var rupiah = number().int().refine(Number.isSafeInteger);
var note = nullable(string().max(200));
/** Project tim, wadah catatan uangnya (About #251). */
var spaceProjectsRowSchema = object({
	...inSpace,
	name: string().min(1).max(80),
	budget: rupiah.positive().nullable()
});
/** Uang masuk atau keluar milik tim; `user_id` = pencatatnya, tanpa project = Umum. */
var spaceMoneyRowSchema = object({
	...inSpace,
	project_id: uuid.nullable(),
	card_id: uuid.nullable(),
	kind: _enum(["in", "out"]),
	amount: rupiah.positive(),
	entry_date: date$1(),
	note,
	receipt_path: string().max(300).nullable(),
	receipt_name: string().max(200).nullable(),
	receipt_type: string().max(150).nullable()
});
var financeGoalsRowSchema = object({
	...syncable,
	name: string().min(1).max(60),
	target_amount: rupiah.positive(),
	due_date: nullable(date),
	is_done: boolean()
});
var financePocketRuleSchema = _enum([
	"fixed",
	"percent",
	"remainder"
]);
var financeRolloverSchema = _enum([
	"carry",
	"to_goal",
	"reset"
]);
var financePocketsRowSchema = object({
	...syncable,
	parent_id: nullable(uuid),
	name: string().min(1).max(40),
	color: nullable(string()),
	rule: financePocketRuleSchema,
	rule_value: rupiah.min(0),
	priority: number().int(),
	is_daily: boolean(),
	due_day: nullable(number().int().min(1).max(31)),
	rollover: financeRolloverSchema,
	rollover_goal_id: nullable(uuid),
	is_archived: boolean()
});
var financeIncomesRowSchema = object({
	...syncable,
	amount: rupiah.positive(),
	received_on: date,
	period_start: date,
	kind: _enum(["salary", "other"]),
	note,
	allocation: record(string(), rupiah)
});
var financeExpensesRowSchema = object({
	...syncable,
	pocket_id: uuid,
	amount: rupiah.positive(),
	spent_at: timestamp$1,
	note
});
var financeTransfersRowSchema = object({
	...syncable,
	from_pocket_id: nullable(uuid),
	to_pocket_id: nullable(uuid),
	to_goal_id: nullable(uuid),
	amount: rupiah.refine((n) => n !== 0),
	kind: _enum(["manual", "rollover"]),
	period_start: date,
	note
});
/** Jenis tantangan yang sudah dihapus (About #132) dibuang; sisanya tetap divalidasi ketat. */
var storedChallengesSchema = preprocess((v) => Array.isArray(v) ? v.filter((c) => typeof c !== "object" || c === null || isKnownChallengeType(c.type)) : v, array(discriminatedUnion("type", [object({
	type: literal("face"),
	holdSeconds: number().int().min(1).max(30),
	requireEyesOpen: boolean()
}), object({
	type: literal("math"),
	questions: number().int().min(1).max(20),
	difficulty: _enum([
		"easy",
		"medium",
		"hard"
	])
})])));
var wakeAlarmsRowSchema = object({
	...syncable,
	device_id: nullable(uuid),
	label: string(),
	time_mode: _enum([
		"fixed",
		"linked_event",
		"linked_prayer"
	]),
	alarm_time: nullable(time),
	repeat_days: array(number().int().min(1).max(7)),
	once_date: nullable(date),
	linked_event_id: nullable(uuid),
	linked_anchor: nullable(_enum(["start", "end"])),
	linked_prayer: nullable(prayerNameSchema),
	offset_minutes: number().int().min(-240).max(240),
	sound: string().min(1),
	volume_percent: number().int().min(10).max(100),
	ramp_seconds: number().int().min(0).max(120),
	vibrate: boolean(),
	challenges: storedChallengesSchema,
	challenge_mode: _enum(["sequence", "random_one"]),
	snooze_max: number().int().min(0).max(5),
	snooze_minutes: number().int().min(1).max(30),
	max_ring_minutes: number().int().min(3).max(60),
	is_enabled: boolean()
});
var wakeLogsRowSchema = object({
	...owned,
	alarm_id: nullable(uuid),
	device_id: nullable(uuid),
	scheduled_for: timestamp$1,
	rang_at: nullable(timestamp$1),
	dismissed_at: nullable(timestamp$1),
	dismissed_by: nullable(_enum([
		"challenge",
		"fallback",
		"timeout",
		"cancelled",
		"emergency"
	])),
	snooze_count: number().int().min(0),
	challenge_results: array(unknown())
});
/** Semua tabel yang disinkronkan, dengan skema barisnya. */
var rowSchemas$1 = {
	profiles: profilesRowSchema,
	user_settings: userSettingsRowSchema,
	devices: devicesRowSchema,
	spaces: spacesRowSchema,
	space_members: spaceMembersRowSchema,
	events: eventsRowSchema,
	event_exceptions: eventExceptionsRowSchema,
	checkins: checkinsRowSchema,
	activity_types: activityTypesRowSchema,
	goals: goalsRowSchema,
	books: booksRowSchema,
	reading_progress: readingProgressRowSchema,
	book_annotations: bookAnnotationsRowSchema,
	whiteboards: whiteboardsRowSchema,
	whiteboard_files: whiteboardFilesRowSchema,
	whiteboard_frames: whiteboardFramesRowSchema,
	design_components: designComponentsRowSchema,
	boards: boardsRowSchema,
	board_columns: boardColumnsRowSchema,
	cards: cardsRowSchema,
	card_comments: cardCommentsRowSchema,
	card_attachments: cardAttachmentsRowSchema,
	space_projects: spaceProjectsRowSchema,
	space_money: spaceMoneyRowSchema,
	space_activity: spaceActivityRowSchema,
	activity_sessions: activitySessionsRowSchema,
	space_meetings: spaceMeetingsRowSchema,
	space_meeting_replies: spaceMeetingRepliesRowSchema,
	notebooks: notebooksRowSchema,
	notebook_pages: notebookPagesRowSchema,
	guard_apps: guardAppsRowSchema,
	app_usage_daily: appUsageDailyRowSchema,
	quota_ledger: quotaLedgerRowSchema,
	guard_events: guardEventsRowSchema,
	wake_alarms: wakeAlarmsRowSchema,
	wake_logs: wakeLogsRowSchema,
	coach_reports: object({
		...syncable,
		period_start: date,
		period_end: date,
		metrics: json,
		summary: string(),
		wins: array(unknown()).default([]),
		patterns: array(unknown()).default([]),
		suggestions: array(unknown()),
		suggested_base_quota_minutes: nullable(number().int().min(0).max(1440)),
		status: _enum([
			"new",
			"accepted",
			"dismissed"
		]),
		model: nullable(string())
	}),
	finance_goals: financeGoalsRowSchema,
	finance_pockets: financePocketsRowSchema,
	finance_incomes: financeIncomesRowSchema,
	finance_expenses: financeExpensesRowSchema,
	finance_transfers: financeTransfersRowSchema
};
Object.keys(rowSchemas$1);
// ../../packages/core/src/schemas/online.ts
/**
* Tabel yang TIDAK ikut sync engine: dibaca/ditulis langsung saat online.
* - `book_catalog`: katalog bersama tanpa user_id, ditulis hanya admin yang baru memasukkan
*   password (About #62, #64). Memilih buku dari katalog butuh internet; setelah dipilih, data
*   filenya disalin ke baris `books` pengguna sehingga buku bisa dibuka offline.
* - `app_admins`: status admin, diubah lewat fungsi `admin_set_admin` (About #283).
* - `assistant_quotas`, `admin_actions`: jatah khusus per orang dan riwayat tindakan admin, hanya
*   lewat fungsi database.
* - `space_invites`: undangan ruang tim (5B). Dibuat lewat RPC (token di server), dibaca &
*   dicabut owner/admin saat online. Tidak perlu offline: mengundang memang butuh internet.
* - `assistant_limits`, `assistant_usage`: jatah Asisten (About #279), dibaca lewat fungsi database.
*/
var timestamp = datetime({ offset: true });
var bookCatalogRowSchema = object({
	id: uuid$1(),
	title: string().trim().min(1).max(300),
	author: string().max(200).nullable(),
	language: string().min(1),
	format: _enum(["epub", "pdf"]),
	/** `catalog/<id>.<format>` di bucket `book-files`. */
	file_path: string().startsWith("catalog/"),
	/** `catalog/<id>.jpg` di bucket `book-covers`. */
	cover_path: string().startsWith("catalog/").nullable(),
	file_size_bytes: number().int().positive(),
	total_pages: number().int().positive().nullable(),
	created_by: uuid$1().nullable(),
	created_at: timestamp,
	updated_at: timestamp,
	deleted_at: timestamp.nullable()
});
object({
	user_id: uuid$1(),
	created_at: timestamp
});
var invitableRoleSchema = _enum([
	"admin",
	"editor",
	"viewer"
]);
object({
	id: uuid$1(),
	space_id: uuid$1(),
	user_id: uuid$1(),
	email: string().nullable(),
	role: invitableRoleSchema,
	token_hash: string(),
	expires_at: timestamp,
	max_uses: number().int().positive().nullable(),
	used_count: number().int().min(0),
	revoked_at: timestamp.nullable(),
	created_at: timestamp,
	updated_at: timestamp,
	deleted_at: timestamp.nullable()
});
object({
	id: uuid$1(),
	token: string().regex(/^[0-9a-f]{48}$/),
	expires_at: timestamp
});
var inviteStatusSchema = _enum([
	"valid",
	"expired",
	"revoked",
	"used_up",
	"wrong_email",
	"member"
]);
object({
	invite_id: uuid$1(),
	space_id: uuid$1(),
	space_name: string(),
	space_color: string().nullable(),
	role: invitableRoleSchema,
	inviter_name: string(),
	status: inviteStatusSchema,
	expires_at: timestamp
}).omit({ status: true });
object({
	id: boolean(),
	enabled: boolean(),
	photos_per_day: number().int(),
	messages_per_day: number().int(),
	monthly_budget_micros: number().int(),
	money_access: _enum([
		"off",
		"admin",
		"all"
	]),
	plans_access: _enum([
		"off",
		"admin",
		"all"
	]),
	updated_by: uuid$1().nullable(),
	created_at: timestamp,
	updated_at: timestamp
});
object({
	user_id: uuid$1(),
	usage_date: date$1(),
	photos: number().int(),
	messages: number().int(),
	cost_micros: number().int(),
	created_at: timestamp,
	updated_at: timestamp
});
object({
	user_id: uuid$1(),
	photos_per_day: number().int(),
	messages_per_day: number().int(),
	created_at: timestamp,
	updated_at: timestamp
});
object({
	id: uuid$1(),
	actor_id: uuid$1().nullable(),
	target_id: uuid$1().nullable(),
	action: string(),
	detail: unknown(),
	created_at: timestamp
});
bookCatalogRowSchema.pick({
	id: true,
	title: true,
	author: true,
	language: true,
	format: true,
	file_path: true,
	cover_path: true,
	file_size_bytes: true,
	total_pages: true
});
bookCatalogRowSchema.pick({
	title: true,
	author: true
});
object({
	user_id: uuid$1(),
	display_name: string(),
	avatar_path: string().nullable()
});
object({
	user_id: uuid$1(),
	display_name: string(),
	avatar_path: string().nullable(),
	headline: string().nullable(),
	bio: string().nullable(),
	cover: _enum(COVERS).catch("charcoal"),
	focus_seconds: number().int().nullable(),
	tasks_done: number().int().nullable(),
	books_written: number().int().nullable()
});
object({
	user_id: uuid$1(),
	status: _enum([
		"working",
		"idle",
		"online"
	]),
	card_id: uuid$1().nullable(),
	started_at: timestamp.nullable(),
	platform: string().max(20)
});
var iso = datetime({ offset: true });
/** Hasil satu tantangan (08 §8), dari native. */
var challengeResultSchema = object({
	type: challengeTypeSchema,
	passed: boolean(),
	seconds: number().min(0),
	attempts: number().int().min(0)
});
object({
	id: uuid$1(),
	alarmId: uuid$1().nullable(),
	scheduledFor: iso,
	rangAt: iso.nullable(),
	dismissedAt: iso.nullable(),
	dismissedBy: _enum([
		"challenge",
		"fallback",
		"timeout",
		"cancelled",
		"emergency"
	]).nullable(),
	snoozeCount: number().int().min(0),
	challengeResults: array(challengeResultSchema)
});
function secondsToWake(log) {
	if (log.dismissed_at === null) return null;
	const rang = Date.parse(log.rang_at ?? log.scheduled_for);
	return (Date.parse(log.dismissed_at) - rang) / 1e3;
}
var UNCOUNTED = [
	null,
	"cancelled",
	"emergency"
];
/** Alarmnya sampai selesai: bukan dibatalkan, dibungkam, atau masih berbunyi. */
function isWakeCounted(log) {
	return !UNCOUNTED.includes(log.dismissed_by);
}
function isWakeOnTime(log) {
	if (log.dismissed_by !== "challenge" || log.snooze_count > 0) return false;
	const seconds = secondsToWake(log);
	return seconds !== null && seconds <= 300;
}
/** Statistik Wake Up (08 §8). */
function wakeStats(logs) {
	const finished = logs.filter(isWakeCounted);
	const onTime = finished.filter(isWakeOnTime).length;
	const durations = finished.filter((l) => l.dismissed_by !== "timeout").map(secondsToWake).filter((s) => s !== null);
	const perType = /* @__PURE__ */ new Map();
	for (const log of finished) for (const raw of log.challenge_results) {
		const parsed = challengeResultSchema.safeParse(raw);
		if (!parsed.success) continue;
		const entry = perType.get(parsed.data.type) ?? {
			seconds: 0,
			count: 0
		};
		entry.seconds += parsed.data.seconds;
		entry.count += 1;
		perType.set(parsed.data.type, entry);
	}
	let hardest = null;
	let worst = -1;
	for (const [type, { seconds, count }] of perType) {
		const mean = seconds / count;
		if (mean > worst) {
			worst = mean;
			hardest = type;
		}
	}
	return {
		total: finished.length,
		onTime,
		onTimeRatio: finished.length > 0 ? onTime / finished.length : null,
		averageSecondsToWake: durations.length > 0 ? durations.reduce((a, b) => a + b, 0) / durations.length : null,
		hardestChallenge: hardest,
		emergencies: logs.filter((l) => l.dismissed_by === "emergency").length
	};
}
// ../../packages/core/src/guard/history.ts
/** Jatah Waktu Santai satu hari = Σ delta ledger yang tidak dihapus (≥ 0). */
function grantedMinutesOn(ledger, day) {
	const total = ledger.filter((r) => r.ledger_date === day && r.deleted_at === null).reduce((sum, r) => sum + r.delta_minutes, 0);
	return Math.max(0, total);
}
// ../../packages/core/src/coach/period.ts
/**
* Minggu yang dilaporkan di Saran mingguan (04 §7), Senin–Minggu menurut hari produktif pengguna.
*
* Senin sampai Rabu laporannya tentang minggu sebelumnya: minggu yang baru jalan sehari belum bisa
* bercerita apa-apa, padahal satu minggu hanya punya satu laporan (unik `(user_id, period_start)`).
* Cron membuatnya saat hari & jam pilihan pengguna tiba; tombolnya boleh kapan saja.
*/
/** 1 = Senin … 7 = Minggu. */
function isoWeekday(day) {
	const dow = dayOfWeek(day);
	return dow === 0 ? 7 : dow;
}
/** Hari 1–3 (Senin–Rabu) melaporkan minggu sebelumnya. */
var reportsLastWeek = (weekday) => weekday <= 3;
function reportedWeek(day) {
	const monday = weekStart(day);
	return reportsLastWeek(isoWeekday(day)) ? addDays(monday, -7) : monday;
}
function coachPeriod(now, options) {
	const today = productiveDay(now, options);
	const start = reportedWeek(today);
	const end = addDays(start, 6);
	const lastDay = today < end ? today : end;
	const days = [];
	for (let day = start; day <= lastDay; day = addDays(day, 1)) days.push(day);
	return {
		start,
		end,
		today,
		days,
		lastDay
	};
}
/** Jam pilihannya di hari produktif `today` sudah lewat. */
function timePassed(settings, now, today, timeZone) {
	const local = localTimeOf(now, timeZone);
	return local.day !== today || local.minutes >= parseClock(settings.weeklyTime);
}
/**
* Cron per jam memakai ini untuk memilih pengguna: menyala, minggu yang dilaporkan belum punya
* laporan, dan hari/jam pilihan (`weeklyDay`, `weeklyTime`) di zona waktu pengguna sudah lewat.
*/
function isCoachDue(settings, now, options, hasReport) {
	if (!settings.enabled || hasReport) return false;
	const { today } = coachPeriod(now, options);
	const weekday = isoWeekday(today);
	if (reportsLastWeek(weekday) !== reportsLastWeek(settings.weeklyDay)) return false;
	if (weekday !== settings.weeklyDay) return weekday > settings.weeklyDay;
	return timePassed(settings, now, today, options.timeZone);
}
/** Hari laporan otomatis berikutnya, melompati minggu yang laporannya sudah ada. */
function nextCoachReport(settings, now, options, reported) {
	const today = productiveDay(now, options);
	let day = addDays(today, (settings.weeklyDay - isoWeekday(today) + 7) % 7);
	if (day === today && timePassed(settings, now, today, options.timeZone)) day = addDays(day, 7);
	while (reported.includes(reportedWeek(day))) day = addDays(day, 7);
	return day;
}
// ../../packages/core/src/coach/metrics.ts
/**
* Metrik mingguan AI Coach (04 §7): **hanya agregat**. Tidak ada judul kartu, catatan, isi buku,
* atau daftar transaksi. Nama aplikasi hanya ikut bila `coach.shareAppNames`, Keuangan hanya bila
* `coach.includeFinance` (12 §7). Angka di laporan selalu diambil dari sini, tidak dikarang AI.
*/
var minutes = number().int().min(0);
var statusCounts = object({
	done: minutes,
	late: minutes,
	missed: minutes,
	skipped: minutes
});
var APP_CATEGORIES = [
	"game",
	"social",
	"video",
	"chat",
	"browser",
	"other"
];
var coachMetricsSchema = object({
	version: literal(1),
	periodStart: string(),
	periodEnd: string(),
	daysCovered: number().int().min(1).max(7),
	productivity: object({
		totalMinutes: minutes,
		weightedMinutes: minutes,
		dailyTargetMinutes: minutes,
		daysTargetMet: minutes,
		byDay: array(object({
			day: string(),
			minutes,
			weightedMinutes: minutes
		})),
		byType: array(object({
			name: string(),
			minutes
		})),
		/** Menit produktif per jam lokal 0–23 selama periode. */
		byHour: array(minutes).length(24),
		streakCurrent: minutes,
		streakBest: minutes,
		averageFocusRating: number().min(1).max(5).nullable()
	}),
	guard: object({
		enabled: boolean(),
		baseDailyMinutes: minutes,
		minDailyMinutes: minutes,
		maxDailyMinutes: minutes,
		grantedMinutes: minutes,
		usedMinutes: minutes,
		byCategory: array(object({
			category: _enum(APP_CATEGORIES),
			minutes
		})),
		/** Hanya bila `shareAppNames`. */
		byApp: array(object({
			name: string(),
			minutes
		})).nullable(),
		lazyLocks: minutes,
		emergencyUnlocks: minutes,
		quotaExhaustedDays: minutes
	}),
	checkins: object({
		total: statusCounts,
		bySource: object({
			event: statusCounts,
			prayer: statusCounts,
			sleep: statusCounts,
			wake: statusCounts
		})
	}),
	wake: object({
		total: minutes,
		onTime: minutes,
		averageSecondsToWake: number().min(0).nullable()
	}),
	/** Hanya bila `includeFinance`: persen terpakai per pos periode berjalan. */
	finance: object({ pockets: array(object({
		name: string(),
		percentUsed: minutes,
		over: boolean()
	})) }).nullable()
});
var toMinutes = (seconds) => Math.round(seconds / 60);
var emptyCounts = () => ({
	done: 0,
	late: 0,
	missed: 0,
	skipped: 0
});
function topEntries(map, limit) {
	return [...map.entries()].filter(([, seconds]) => toMinutes(seconds) > 0).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, limit);
}
function computeCoachMetrics(input) {
	const options = {
		timeZone: input.timeZone,
		dayStart: input.dayStart
	};
	const period = coachPeriod(input.now, options);
	const inPeriod = (day) => day >= period.start && day <= period.lastDay;
	const { productivity: prod, guard, coach } = input.settings;
	const totals = dailyTotals(input.sessions, input.types, options);
	const target = prod.dailyTargetMinutes;
	const byDay = period.days.map((day) => {
		const total = totals.get(day);
		return {
			day,
			minutes: toMinutes(total?.seconds ?? 0),
			weightedMinutes: toMinutes(total?.weightedSeconds ?? 0)
		};
	});
	const typeName = new Map(input.types.map((t) => [t.id, t.name]));
	const byTypeSeconds = /* @__PURE__ */ new Map();
	for (const day of period.days) for (const [typeId, seconds] of Object.entries(totals.get(day)?.byType ?? {})) {
		const name = typeName.get(typeId) ?? "?";
		byTypeSeconds.set(name, (byTypeSeconds.get(name) ?? 0) + seconds);
	}
	const periodSessions = input.sessions.filter((s) => s.deleted_at === null && inPeriod(productiveDay(s.started_at, options)));
	const ratings = periodSessions.map((s) => s.focus_rating).filter((r) => r !== null);
	const streaks = streak(totals, period.today, target);
	const appByid = new Map(input.apps.filter((a) => a.deleted_at === null).map((a) => [a.app_id, a]));
	const usage = input.usage.filter((u) => u.is_limited && inPeriod(u.usage_date));
	const byCategorySeconds = /* @__PURE__ */ new Map();
	const byAppSeconds = /* @__PURE__ */ new Map();
	for (const row of usage) {
		const app = appByid.get(row.app_id);
		const category = app?.category ?? "other";
		byCategorySeconds.set(category, (byCategorySeconds.get(category) ?? 0) + row.foreground_seconds);
		const name = app?.display_name ?? row.app_id;
		byAppSeconds.set(name, (byAppSeconds.get(name) ?? 0) + row.foreground_seconds);
	}
	const events = input.guardEvents.filter((e) => inPeriod(productiveDay(e.occurred_at, options)));
	const count = (kind) => events.filter((e) => e.kind === kind).length;
	const exhaustedDays = new Set(events.filter((e) => e.kind === "quota_exhausted").map((e) => productiveDay(e.occurred_at, options)));
	const total = emptyCounts();
	const bySource = {
		event: emptyCounts(),
		prayer: emptyCounts(),
		sleep: emptyCounts(),
		wake: emptyCounts()
	};
	for (const c of input.checkins) {
		if (c.deleted_at !== null || !inPeriod(c.occurrence_date)) continue;
		total[c.status] += 1;
		bySource[c.source][c.status] += 1;
	}
	const wake = wakeStats(input.wakeLogs.filter((l) => inPeriod(productiveDay(l.scheduled_for, options))));
	const metrics = {
		version: 1,
		periodStart: period.start,
		periodEnd: period.end,
		daysCovered: period.days.length,
		productivity: {
			totalMinutes: byDay.reduce((sum, d) => sum + d.minutes, 0),
			weightedMinutes: byDay.reduce((sum, d) => sum + d.weightedMinutes, 0),
			dailyTargetMinutes: target,
			daysTargetMet: target > 0 ? period.days.filter((day) => (totals.get(day)?.weightedSeconds ?? 0) >= target * 60).length : 0,
			byDay,
			byType: topEntries(byTypeSeconds, 8).map(([name, seconds]) => ({
				name,
				minutes: toMinutes(seconds)
			})),
			byHour: hourlyDistribution(periodSessions, input.types, options).map(toMinutes),
			streakCurrent: streaks.current,
			streakBest: streaks.best,
			averageFocusRating: ratings.length > 0 ? Math.round(ratings.reduce((a, b) => a + b, 0) / ratings.length * 10) / 10 : null
		},
		guard: {
			enabled: guard.enabled,
			baseDailyMinutes: guard.baseDailyMinutes,
			minDailyMinutes: guard.minDailyMinutes,
			maxDailyMinutes: guard.maxDailyMinutes,
			grantedMinutes: period.days.reduce((sum, day) => sum + grantedMinutesOn(input.ledger, day), 0),
			usedMinutes: toMinutes(usage.reduce((sum, u) => sum + u.foreground_seconds, 0)),
			byCategory: APP_CATEGORIES.map((category) => ({
				category,
				minutes: toMinutes(byCategorySeconds.get(category) ?? 0)
			})).filter((c) => c.minutes > 0),
			byApp: coach.shareAppNames ? topEntries(byAppSeconds, 5).map(([name, seconds]) => ({
				name,
				minutes: toMinutes(seconds)
			})) : null,
			lazyLocks: count("lazy_lock"),
			emergencyUnlocks: count("emergency_unlock"),
			quotaExhaustedDays: exhaustedDays.size
		},
		checkins: {
			total,
			bySource
		},
		wake: {
			total: wake.total,
			onTime: wake.onTime,
			averageSecondsToWake: wake.averageSecondsToWake === null ? null : Math.round(wake.averageSecondsToWake)
		},
		finance: coach.includeFinance && input.financePockets ? { pockets: input.financePockets.filter((p) => p.plan > 0).map((p) => ({
			name: p.name,
			percentUsed: Math.round(Math.max(0, p.spent) / p.plan * 100),
			over: p.spent > p.plan
		})) } : null
	};
	return coachMetricsSchema.parse(metrics);
}
// ../../packages/core/src/coach/prompt.ts
var integer = { type: "integer" };
function action(type, payload, required) {
	return {
		type: "object",
		additionalProperties: false,
		required: ["type", "payload"],
		properties: {
			type: {
				type: "string",
				enum: [type]
			},
			payload: {
				type: "object",
				additionalProperties: false,
				required,
				properties: payload
			}
		}
	};
}
var COACH_REPORT_JSON_SCHEMA = {
	type: "object",
	additionalProperties: false,
	required: [
		"summary",
		"wins",
		"patterns",
		"suggestions",
		"suggestedBaseQuotaMinutes"
	],
	properties: {
		summary: { type: "string" },
		wins: {
			type: "array",
			items: { type: "string" }
		},
		patterns: {
			type: "array",
			items: { type: "string" }
		},
		suggestions: {
			type: "array",
			items: {
				type: "object",
				additionalProperties: false,
				required: [
					"title",
					"detail",
					"action"
				],
				properties: {
					title: { type: "string" },
					detail: { type: "string" },
					action: { anyOf: [
						{ type: "null" },
						action("adjust_base_quota", { minutes: integer }, ["minutes"]),
						action("set_goal", { dailyTargetMinutes: integer }, ["dailyTargetMinutes"]),
						action("bonus_once", { minutes: integer }, ["minutes"]),
						action("add_event", {
							title: { type: "string" },
							startTime: { type: "string" },
							durationMinutes: integer
						}, [
							"title",
							"startTime",
							"durationMinutes"
						])
					] }
				}
			}
		},
		suggestedBaseQuotaMinutes: { anyOf: [integer, { type: "null" }] }
	}
};
var LANGUAGE = {
	id: "Bahasa Indonesia, casual and friendly (address the user as \"kamu\")",
	en: "English, casual and friendly"
};
function coachSystemPrompt(locale) {
	return `You write the weekly suggestions inside Lazybreaker, an app that helps people beat procrastination. Users plan their day, log productive time, and earn "Waktu Santai" (daily leisure minutes for games, social media and video apps); once those run out, the app locks them. They also wake up with alarms that need a small challenge to stop.

Each week you receive that user's aggregate metrics as JSON and write a short report they read in the app. It should feel like a supportive friend who looked at their week: honest, specific, never shaming or moralizing. A weak week is information, not a failure. Stay with everyday habits; no medical, psychological or financial advice.

Write every text field in ${LANGUAGE[locale]}.

- summary: 2 or 3 sentences, at most 60 words. It is shown right above your suggestions.
- Quote only numbers that appear in the metrics; do not estimate or invent figures. An area whose numbers are all zero or empty probably isn't used yet: leave it out rather than reading a pattern into it.
- wins: up to 3 concrete things that went well.
- patterns: up to 3 observations. productivity.byHour holds productive minutes for each local hour 0–23, useful for spotting when focus is strongest or weakest.
- suggestions: up to 3 small steps for the coming week. The user can apply an action with one tap, so attach one only when it fits exactly; otherwise set action to null.
  - adjust_base_quota {minutes}: new daily base leisure minutes, within ±20% of guard.baseDailyMinutes and inside [guard.minDailyMinutes, guard.maxDailyMinutes]. Only when guard.enabled is true.
  - set_goal {dailyTargetMinutes}: new daily productive target, within ±20% of productivity.dailyTargetMinutes.
  - bonus_once {minutes}: a one-time leisure bonus of 1–15 minutes, as a reward for a clearly good week. Only when guard.enabled is true.
  - add_event {title, startTime "HH:MM", durationMinutes}: a habit worth putting on the schedule, title up to 60 characters.
- suggestedBaseQuotaMinutes: the base leisure quota you recommend for next week (same limits as adjust_base_quota), or null to keep it or when guard.enabled is false. Raise it when the daily target was met on most days; lower it when leisure use crowded out productive time.
- metrics.finance, when present, shows how much of each budget pocket is used; mention it briefly only if a pocket went over.`;
}
function coachUserPrompt(metrics) {
	return `Metrics for ${metrics.periodStart} to ${metrics.periodEnd} (${metrics.daysCovered} of 7 days so far):

\`\`\`json
${JSON.stringify(metrics, null, 2)}
\`\`\``;
}
// ../../packages/core/src/coach/report.ts
/**
* Isi laporan AI Coach (04 §7) dan pengamannya. AI **tidak pernah** mengubah apa pun: saran hanya
* berlaku setelah pengguna menekan "Terapkan", dan angkanya di-clamp di sini (lalu sekali lagi di
* aplikasi saat diterapkan). Balasan AI yang rusak → `null` → laporan template deterministik.
*
* Teks template tidak disimpan sebagai kalimat: hanya `key` + `params`, kalimatnya dibuat UI lewat
* i18n (`coach.template.*`), sehingga laporan cadangan tetap ikut bahasa aplikasi.
*/
/** Hadiah satu kali dibatasi kecil: ini bonus, bukan cara memutihkan kuota. */
var BONUS_MAX_MINUTES = 15;
var clock = string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
var params = record(string(), union([number(), string()]));
var coachActionSchema = discriminatedUnion("type", [
	object({
		type: literal("adjust_base_quota"),
		payload: object({ minutes: number().int().min(0).max(1440) })
	}),
	object({
		type: literal("set_goal"),
		payload: object({ dailyTargetMinutes: number().int().min(0).max(1440) })
	}),
	object({
		type: literal("bonus_once"),
		payload: object({ minutes: number().int().min(1).max(15) })
	}),
	object({
		type: literal("add_event"),
		payload: object({
			title: string().min(1).max(60),
			startTime: clock,
			durationMinutes: number().int().min(5).max(240)
		})
	})
]);
var coachInsightSchema = object({
	text: string().max(200),
	key: string().nullable(),
	params
});
var coachSuggestionSchema = object({
	title: string().max(120),
	detail: string().max(400),
	key: string().nullable(),
	params,
	action: coachActionSchema.nullable()
});
var coachReportContentSchema = object({
	/** Kosong = laporan template (ringkasan dibuat UI dari metrik). */
	summary: string().max(2e3),
	wins: array(coachInsightSchema).max(4),
	patterns: array(coachInsightSchema).max(4),
	suggestions: array(coachSuggestionSchema).max(3),
	suggestedBaseQuotaMinutes: number().int().min(0).max(1440).nullable()
});
var SUMMARY_MAX_WORDS = 150;
/** ±20% dari jatah dasar saat ini dan di dalam `[min, max]` Guard. */
function clampBaseQuota(minutes, guard) {
	const base = guard.baseDailyMinutes;
	const low = Math.max(guard.minDailyMinutes, Math.round(base * .8));
	const high = Math.min(guard.maxDailyMinutes, Math.round(base * 1.2));
	if (low > high) return Math.min(Math.max(base, guard.minDailyMinutes), guard.maxDailyMinutes);
	return Math.min(high, Math.max(low, Math.round(minutes)));
}
/** Target harian juga dibatasi ±20% agar saran tidak drastis; minimal 15 menit. */
function clampDailyGoal(minutes, current) {
	const low = Math.max(15, Math.round(current * .8));
	const high = Math.max(low, Math.min(720, Math.round(current * 1.2)));
	return Math.min(high, Math.max(low, Math.round(minutes)));
}
var insight = (key, p = {}) => ({
	text: "",
	key,
	params: p
});
var suggestion = (key, action, p = {}) => ({
	title: "",
	detail: "",
	key,
	params: p,
	action
});
function peakHour(byHour) {
	let best = -1;
	let hour = null;
	byHour.forEach((minutes, h) => {
		if (minutes > best && minutes > 0) {
			best = minutes;
			hour = h;
		}
	});
	return hour;
}
/** Laporan tanpa AI: dipakai saat kunci API tidak ada, AI gagal, atau balasannya tidak valid. */
function templateReport(metrics, settings) {
	const { productivity: p, guard: g, wake } = metrics;
	const wins = [];
	const patterns = [];
	const suggestions = [];
	if (p.daysTargetMet > 0) wins.push(insight("targetDays", {
		count: p.daysTargetMet,
		days: metrics.daysCovered
	}));
	if (p.streakCurrent >= 2) wins.push(insight("streak", { count: p.streakCurrent }));
	if (wake.total > 0 && wake.onTime > 0) wins.push(insight("wakeOnTime", {
		count: wake.onTime,
		total: wake.total
	}));
	const hour = peakHour(p.byHour);
	if (hour !== null) patterns.push(insight("peakHour", { hour }));
	const topType = p.byType[0];
	if (topType) patterns.push(insight("topType", {
		name: topType.name,
		minutes: topType.minutes
	}));
	if (g.enabled && g.quotaExhaustedDays > 0) patterns.push(insight("quotaExhausted", { count: g.quotaExhaustedDays }));
	const ratio = metrics.daysCovered > 0 ? p.daysTargetMet / metrics.daysCovered : 0;
	let suggestedBase = null;
	if (g.enabled && metrics.daysCovered >= 3 && ratio >= .7) {
		const next = clampBaseQuota(g.baseDailyMinutes * 1.1, settings.guard);
		if (next !== g.baseDailyMinutes) {
			suggestedBase = next;
			suggestions.push(suggestion("quotaUp", {
				type: "adjust_base_quota",
				payload: { minutes: next }
			}, { minutes: next }));
		}
	} else if (p.totalMinutes === 0) suggestions.push(suggestion("startTracking", null));
	else if (p.dailyTargetMinutes > 0 && metrics.daysCovered >= 3 && ratio <= .3) {
		const goal = clampDailyGoal(p.dailyTargetMinutes * .8, p.dailyTargetMinutes);
		suggestions.push(suggestion("goalDown", {
			type: "set_goal",
			payload: { dailyTargetMinutes: goal }
		}, { minutes: goal }));
	}
	if (wake.total >= 3 && wake.onTime / wake.total < .5) suggestions.push(suggestion("wakeLate", null));
	if (g.emergencyUnlocks >= 3) suggestions.push(suggestion("emergency", null, { count: g.emergencyUnlocks }));
	if (suggestions.length === 0) suggestions.push(suggestion("keepGoing", null));
	return coachReportContentSchema.parse({
		summary: "",
		wins: wins.slice(0, 4),
		patterns: patterns.slice(0, 4),
		suggestions: suggestions.slice(0, 3),
		suggestedBaseQuotaMinutes: suggestedBase
	});
}
var aiActionSchema = discriminatedUnion("type", [
	object({
		type: literal("adjust_base_quota"),
		payload: object({ minutes: number() })
	}),
	object({
		type: literal("set_goal"),
		payload: object({ dailyTargetMinutes: number() })
	}),
	object({
		type: literal("bonus_once"),
		payload: object({ minutes: number() })
	}),
	object({
		type: literal("add_event"),
		payload: object({
			title: string(),
			startTime: clock,
			durationMinutes: number()
		})
	})
]);
var aiReplySchema = object({
	summary: string().trim().min(1).refine((s) => s.split(/\s+/).length <= 150),
	wins: array(string()),
	patterns: array(string()),
	suggestions: array(object({
		title: string().trim().min(1),
		detail: string(),
		action: unknown().optional()
	})),
	suggestedBaseQuotaMinutes: number().nullable()
});
function sanitizeAction(raw, metrics, settings) {
	if (raw === null || raw === void 0) return null;
	const parsed = aiActionSchema.safeParse(raw);
	if (!parsed.success) return null;
	const action = parsed.data;
	switch (action.type) {
		case "adjust_base_quota": return settings.guard.enabled ? {
			type: action.type,
			payload: { minutes: clampBaseQuota(action.payload.minutes, settings.guard) }
		} : null;
		case "bonus_once": return settings.guard.enabled ? {
			type: action.type,
			payload: { minutes: Math.min(15, Math.max(1, Math.round(action.payload.minutes))) }
		} : null;
		case "set_goal": return {
			type: action.type,
			payload: { dailyTargetMinutes: clampDailyGoal(action.payload.dailyTargetMinutes, metrics.productivity.dailyTargetMinutes) }
		};
		case "add_event": {
			const title = action.payload.title.trim().slice(0, 60);
			if (title === "") return null;
			const duration = Math.min(240, Math.max(5, Math.round(action.payload.durationMinutes)));
			return {
				type: action.type,
				payload: {
					title,
					startTime: action.payload.startTime,
					durationMinutes: duration
				}
			};
		}
	}
}
var text = (s, max) => ({
	text: s.trim().slice(0, max),
	key: null,
	params: {}
});
/** Balasan AI → isi laporan yang aman, atau `null` bila bentuknya tidak bisa dipercaya. */
function normalizeAiReport(raw, metrics, settings) {
	const parsed = aiReplySchema.safeParse(raw);
	if (!parsed.success) return null;
	const reply = parsed.data;
	const content = {
		summary: reply.summary.slice(0, 2e3),
		wins: reply.wins.filter((w) => w.trim() !== "").slice(0, 4).map((w) => text(w, 200)),
		patterns: reply.patterns.filter((w) => w.trim() !== "").slice(0, 4).map((w) => text(w, 200)),
		suggestions: reply.suggestions.slice(0, 3).map((s) => ({
			title: s.title.slice(0, 120),
			detail: s.detail.trim().slice(0, 400),
			key: null,
			params: {},
			action: sanitizeAction(s.action, metrics, settings)
		})),
		suggestedBaseQuotaMinutes: settings.guard.enabled && reply.suggestedBaseQuotaMinutes !== null ? clampBaseQuota(reply.suggestedBaseQuotaMinutes, settings.guard) : null
	};
	const checked = coachReportContentSchema.safeParse(content);
	return checked.success ? checked.data : null;
}
// ../../packages/core/src/coach/run.ts
async function buildCoachReport(args) {
	const template = (error) => ({
		content: templateReport(args.metrics, args.settings),
		model: null,
		source: "template",
		error
	});
	if (!args.generate) return template(null);
	try {
		const content = normalizeAiReport(await args.generate({
			system: coachSystemPrompt(args.locale),
			user: coachUserPrompt(args.metrics),
			schema: COACH_REPORT_JSON_SCHEMA
		}), args.metrics, args.settings);
		if (!content) return template("invalid_reply");
		return {
			content,
			model: args.model ?? null,
			source: "ai",
			error: null
		};
	} catch (error) {
		return template(error instanceof Error ? error.message : String(error));
	}
}
/** Baris untuk `insert into coach_reports` (service role; pengguna tidak punya policy INSERT). */
function coachReportInsert(userId, metrics, built) {
	return {
		user_id: userId,
		period_start: metrics.periodStart,
		period_end: metrics.periodEnd,
		metrics,
		summary: built.content.summary,
		wins: built.content.wins,
		patterns: built.content.patterns,
		suggestions: built.content.suggestions,
		suggested_base_quota_minutes: built.content.suggestedBaseQuotaMinutes,
		model: built.model
	};
}
// ../../packages/core/src/finance/period.ts
/**
* Periode keuangan = dari tanggal gajian sampai sehari sebelum gajian berikutnya (12 §2).
* Tanggal gajian 29–31 di bulan yang lebih pendek memakai hari terakhir bulan itu.
* Semua tanggal berupa hari lokal `YYYY-MM-DD`; fungsi murni (tanpa jam sistem).
*/
var pad = (n) => String(n).padStart(2, "0");
function assertPayday(payday) {
	if (!Number.isInteger(payday) || payday < 1 || payday > 31) throw new RangeError(`Tanggal gajian harus 1–31, bukan ${payday}`);
}
/** Tanggal gajian efektif di bulan `month` (1–12). */
function paydayIn(year, month, payday) {
	assertPayday(payday);
	const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
	return `${year}-${pad(month)}-${pad(Math.min(payday, last))}`;
}
function shiftMonth(year, month, delta) {
	const index = year * 12 + (month - 1) + delta;
	return [Math.floor(index / 12), index % 12 + 1];
}
function periodOf(day, payday) {
	assertPayday(payday);
	const [y, m] = day.split("-").map(Number);
	const [sy, sm] = day >= paydayIn(y, m, payday) ? [y, m] : shiftMonth(y, m, -1);
	const start = paydayIn(sy, sm, payday);
	const next = paydayIn(...shiftMonth(sy, sm, 1), payday);
	return {
		start,
		end: addDays(next, -1),
		next
	};
}
// ../../packages/core/src/finance/balance.ts
/**
* `period_start` disimpan memakai tanggal gajian saat dicatat. Setelah tanggal gajian diubah,
* baris lama dipetakan ke periode (gajian baru) yang memuat tanggal itu, supaya tidak hilang dari
* saldo. Baris penutupan (`rollover`) tidak disentuh: selalu dihitung ulang dari data.
*/
function alignToPayday(data, payday) {
	const align = (row) => {
		const start = periodOf(row.period_start, payday).start;
		return start === row.period_start ? row : {
			...row,
			period_start: start
		};
	};
	return {
		...data,
		incomes: data.incomes.map(align),
		transfers: data.transfers.map((t) => t.kind === "rollover" ? t : align(t))
	};
}
/** Σ jatah per pos dari semua pemasukan sebuah periode (untuk pemasukan kedua, 12 §3). */
function periodAllocated(incomes, periodStart) {
	const sum = {};
	for (const income of incomes) {
		if (income.deleted_at !== null || income.period_start !== periodStart) continue;
		for (const [id, amount] of Object.entries(income.allocation)) sum[id] = (sum[id] ?? 0) + amount;
	}
	return sum;
}
function periodBalances(data, period, timeZone, options = {}) {
	const pockets = data.pockets;
	const parentOf = new Map(pockets.map((p) => [p.id, p.parent_id]));
	const children = /* @__PURE__ */ new Map();
	for (const p of pockets) {
		if (p.parent_id === null) continue;
		children.set(p.parent_id, [...children.get(p.parent_id) ?? [], p.id]);
	}
	const zero = (id) => ({
		id,
		allocated: 0,
		carried: 0,
		transferIn: 0,
		transferOut: 0,
		spent: 0,
		own: 0,
		total: 0
	});
	const all = new Map(pockets.map((p) => [p.id, zero(p.id)]));
	const get = (id) => {
		let b = all.get(id);
		if (!b) {
			b = zero(id);
			all.set(id, b);
		}
		return b;
	};
	let general = options.generalCarried ?? 0;
	let income = 0;
	const allocated = periodAllocated(data.incomes, period.start);
	for (const row of data.incomes) {
		if (row.deleted_at !== null || row.period_start !== period.start) continue;
		income += row.amount;
		const topLevel = Object.entries(row.allocation).filter(([id]) => (parentOf.get(id) ?? null) === null).reduce((sum, [, amount]) => sum + amount, 0);
		general += row.amount - topLevel;
	}
	for (const [id, amount] of Object.entries(allocated)) {
		const childSum = (children.get(id) ?? []).reduce((sum, c) => sum + (allocated[c] ?? 0), 0);
		get(id).allocated = amount - childSum;
	}
	for (const t of data.transfers) {
		if (t.deleted_at !== null || t.period_start !== period.start) continue;
		if (t.kind === "rollover") {
			if (t.to_pocket_id !== null) get(t.to_pocket_id).carried += t.amount;
			else if (t.to_goal_id === null) general += t.amount;
			continue;
		}
		if (t.from_pocket_id !== null) get(t.from_pocket_id).transferOut += t.amount;
		if (t.to_pocket_id !== null) get(t.to_pocket_id).transferIn += t.amount;
	}
	let spent = 0;
	for (const e of data.expenses) {
		if (e.deleted_at !== null) continue;
		const day = toLocalDay(e.spent_at, timeZone);
		if (day < period.start || day > period.end) continue;
		get(e.pocket_id).spent += e.amount;
		spent += e.amount;
	}
	for (const b of all.values()) b.own = b.allocated + b.carried + b.transferIn - b.transferOut - b.spent;
	const active = new Set(pockets.filter((p) => p.deleted_at === null && !p.is_archived).map((p) => p.id));
	const totalOf = (id) => (all.get(id)?.own ?? 0) + (children.get(id) ?? []).filter((c) => active.has(c)).reduce((sum, c) => sum + totalOf(c), 0);
	const visible = {};
	let remaining = 0;
	for (const b of all.values()) {
		b.total = totalOf(b.id);
		if (!active.has(b.id)) {
			general += b.own;
			continue;
		}
		visible[b.id] = b;
		const parent = parentOf.get(b.id) ?? null;
		if (parent === null || !active.has(parent)) remaining += b.total;
	}
	return {
		pockets: visible,
		general,
		income,
		spent,
		remaining: remaining + general
	};
}
// ../../packages/core/src/finance/irregular.ts
/** Tanggal awal periode yang berlaku: tanggal gajian, atau tanggal 1 bila tidak tetap. */
function periodPayday(settings) {
	return settings.incomeType === "irregular" ? 1 : settings.payday;
}
// ../../packages/core/src/coach/job.ts
/**
* Alur Edge Function `coach-weekly` tanpa Supabase/Deno: penyimpanan (`CoachStore`) dan model
* (`generate`) disuntikkan, jadi seluruh keputusan (opt-in, maks 1 laporan per minggu, jadwal cron,
* validasi data) dites di Vitest. Edge Function hanya mengisi dependensi ini lalu memanggil
* `handleCoachRequest` (analogi Laravel: controller tipis, logika di service class).
*/
/** Riwayat sesi untuk streak (hari berturut-turut bisa melewati awal minggu). */
var COACH_STREAK_LOOKBACK_DAYS = 120;
/** Batas pengguna per putaran cron agar satu panggilan tidak melewati batas waktu Edge Function. */
var COACH_CRON_BATCH = 25;
var coachProfileSchema = profilesRowSchema.pick({
	timezone: true,
	locale: true,
	day_start_time: true
});
/** Kolom pengaturan dari `user_settings`; bagian yang rusak jatuh ke nilai bawaan. */
function settingsFromRow(row) {
	const shape = userSettingsSchema.shape;
	const cleaned = Object.fromEntries(Object.keys(shape).map((key) => {
		const value = row?.[key] ?? {};
		return [key, shape[key].safeParse(value).success ? value : {}];
	}));
	return userSettingsSchema.parse(cleaned);
}
var rowSchemas = {
	types: activityTypesRowSchema.pick({
		id: true,
		is_productive: true,
		weight: true,
		name: true
	}),
	sessions: activitySessionsRowSchema.pick({
		id: true,
		activity_type_id: true,
		source: true,
		started_at: true,
		ended_at: true,
		paused_seconds: true,
		active_seconds: true,
		idle_seconds: true,
		idle_kept_seconds: true,
		focus_rating: true,
		deleted_at: true
	}),
	ledger: quotaLedgerRowSchema.pick({
		ledger_date: true,
		delta_minutes: true,
		deleted_at: true
	}),
	usage: appUsageDailyRowSchema.pick({
		device_id: true,
		usage_date: true,
		app_id: true,
		foreground_seconds: true,
		is_limited: true
	}),
	apps: guardAppsRowSchema.pick({
		app_id: true,
		display_name: true,
		category: true,
		deleted_at: true
	}),
	guardEvents: guardEventsRowSchema.pick({
		occurred_at: true,
		kind: true
	}),
	checkins: checkinsRowSchema.pick({
		source: true,
		occurrence_date: true,
		status: true,
		deleted_at: true
	}),
	wakeLogs: wakeLogsRowSchema
};
var financeSchemas = {
	pockets: financePocketsRowSchema.pick({
		id: true,
		parent_id: true,
		name: true,
		is_archived: true,
		deleted_at: true
	}),
	incomes: financeIncomesRowSchema.pick({
		amount: true,
		allocation: true,
		period_start: true,
		deleted_at: true
	}),
	expenses: financeExpensesRowSchema.pick({
		pocket_id: true,
		amount: true,
		spent_at: true,
		deleted_at: true
	}),
	transfers: financeTransfersRowSchema.pick({
		from_pocket_id: true,
		to_pocket_id: true,
		to_goal_id: true,
		amount: true,
		kind: true,
		period_start: true,
		deleted_at: true
	})
};
/** Baris yang gagal validasi dilewati (bukan menggagalkan laporan satu minggu penuh). */
function parseRows(schema, rows) {
	return rows.flatMap((row) => {
		const parsed = schema.safeParse(row);
		return parsed.success ? [parsed.data] : [];
	});
}
function financePockets(raw, settings, today, timeZone) {
	const pockets = parseRows(financeSchemas.pockets, raw.pockets);
	const balances = periodBalances(alignToPayday({
		pockets,
		incomes: parseRows(financeSchemas.incomes, raw.incomes),
		expenses: parseRows(financeSchemas.expenses, raw.expenses),
		transfers: parseRows(financeSchemas.transfers, raw.transfers)
	}, periodPayday(settings.finance)), periodOf(today, periodPayday(settings.finance)), timeZone);
	const names = new Map(pockets.map((p) => [p.id, p.name]));
	return Object.values(balances.pockets).map((b) => ({
		name: names.get(b.id) ?? "?",
		plan: b.allocated + b.carried + b.transferIn - b.transferOut,
		spent: b.spent
	}));
}
/** Satu pengguna: tombol "Buat laporan minggu ini" (`manual`) atau putaran cron (`cron`). */
async function runCoachForUser(userId, trigger, deps) {
	const user = await deps.store.loadUser(userId);
	const profile = coachProfileSchema.safeParse(user?.profile);
	if (!user || !profile.success) return { status: "no_profile" };
	const settings = settingsFromRow(user.settings !== null && typeof user.settings === "object" ? user.settings : null);
	if (!settings.coach.enabled) return { status: "disabled" };
	const options = {
		timeZone: profile.data.timezone,
		dayStart: profile.data.day_start_time
	};
	const period = coachPeriod(deps.now, options);
	const existing = await deps.store.findReportId(userId, period.start);
	if (existing !== null) return {
		status: "exists",
		reportId: existing
	};
	if (trigger === "cron" && !isCoachDue(settings.coach, deps.now, options, false)) return { status: "not_due" };
	const instant = (day) => zonedDateTimeToInstant(day, options.dayStart, options.timeZone).toISOString();
	const financePeriod = settings.coach.includeFinance ? periodOf(period.lastDay, periodPayday(settings.finance)) : null;
	const raw = await deps.store.loadRows({
		userId,
		fromDay: period.start,
		fromInstant: instant(period.start),
		sessionsSince: instant(addDays(period.start, -120)),
		finance: financePeriod ? {
			periodStart: financePeriod.start,
			fromInstant: zonedDateTimeToInstant(financePeriod.start, "00:00", options.timeZone).toISOString()
		} : null
	});
	const metrics = computeCoachMetrics({
		...options,
		now: deps.now,
		settings,
		types: parseRows(rowSchemas.types, raw.types),
		sessions: parseRows(rowSchemas.sessions, raw.sessions).map((s) => ({
			...s,
			note: null
		})),
		ledger: parseRows(rowSchemas.ledger, raw.ledger),
		usage: parseRows(rowSchemas.usage, raw.usage),
		apps: parseRows(rowSchemas.apps, raw.apps),
		guardEvents: parseRows(rowSchemas.guardEvents, raw.guardEvents),
		checkins: parseRows(rowSchemas.checkins, raw.checkins),
		wakeLogs: parseRows(rowSchemas.wakeLogs, raw.wakeLogs),
		financePockets: settings.coach.includeFinance && raw.finance ? financePockets(raw.finance, settings, period.lastDay, options.timeZone) : null
	});
	const built = await buildCoachReport({
		metrics,
		settings,
		locale: profile.data.locale,
		generate: deps.generate,
		model: deps.model
	});
	if (built.error !== null) deps.log?.(`coach: user ${userId} memakai template (${built.error})`);
	const inserted = await deps.store.insertReport(coachReportInsert(userId, metrics, built));
	if (inserted.duplicate) return {
		status: "exists",
		reportId: await deps.store.findReportId(userId, period.start)
	};
	return {
		status: "created",
		reportId: inserted.id,
		source: built.source
	};
}
/** Putaran cron per jam: buat laporan untuk pengguna yang jadwalnya sudah tiba. */
async function runCoachCron(deps) {
	const summary = {
		checked: 0,
		created: 0,
		failed: 0
	};
	for (const userId of await deps.store.listCoachUserIds()) {
		if (summary.created >= 25) break;
		summary.checked += 1;
		try {
			if ((await runCoachForUser(userId, "cron", deps)).status === "created") summary.created += 1;
		} catch (error) {
			summary.failed += 1;
			deps.log?.(`coach: user ${userId} gagal (${error instanceof Error ? error.message : String(error)})`);
		}
	}
	return summary;
}
/** Balasan Edge Function yang dibaca aplikasi (tombol "Buat laporan minggu ini"). */
var coachFunctionReplySchema = object({ reportId: string().nullable().catch(null) });
/** Perbandingan waktu-konstan agar rahasia tidak bisa ditebak dari lama respons. */
function safeEqual(a, b) {
	if (a.length !== b.length) return false;
	let diff = 0;
	for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
	return diff === 0;
}
async function handleCoachRequest(request, deps) {
	if (request.method !== "POST") return {
		status: 405,
		body: { error: "method_not_allowed" }
	};
	if (request.cronSecret !== null) {
		if (!deps.expectedCronSecret || !safeEqual(request.cronSecret, deps.expectedCronSecret)) return {
			status: 401,
			body: { error: "unauthorized" }
		};
		return {
			status: 200,
			body: { ...await runCoachCron(deps) }
		};
	}
	const token = /^Bearer\s+(.+)$/i.exec(request.authorization ?? "")?.[1];
	const userId = token ? await deps.verifyUser(token) : null;
	if (!userId) return {
		status: 401,
		body: { error: "unauthorized" }
	};
	const result = await runCoachForUser(userId, "manual", deps);
	switch (result.status) {
		case "created": return {
			status: 201,
			body: result
		};
		case "exists": return {
			status: 409,
			body: result
		};
		case "disabled": return {
			status: 403,
			body: { error: "coach_disabled" }
		};
		default: return {
			status: 404,
			body: { error: result.status }
		};
	}
}
export { APP_CATEGORIES, BONUS_MAX_MINUTES, COACH_CRON_BATCH, COACH_REPORT_JSON_SCHEMA, COACH_STREAK_LOOKBACK_DAYS, SUMMARY_MAX_WORDS, buildCoachReport, clampBaseQuota, clampDailyGoal, coachActionSchema, coachFunctionReplySchema, coachInsightSchema, coachMetricsSchema, coachPeriod, coachProfileSchema, coachReportContentSchema, coachReportInsert, coachSuggestionSchema, coachSystemPrompt, coachUserPrompt, computeCoachMetrics, handleCoachRequest, isCoachDue, nextCoachReport, normalizeAiReport, reportsLastWeek, runCoachCron, runCoachForUser, settingsFromRow, templateReport };
