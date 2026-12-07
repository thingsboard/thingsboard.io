// Lazy-loaded module for the ThingsBoard Private Cloud calculator.
// See `calc-tb-payg.ts` for the lazy-load pattern rationale.

import { makeModalController } from '@root/scripts/pricing/modal-controller';
import {
	makeInteractionPusher,
	bindCtaTracking,
	bindExportButtons,
	pushCalculatorOpen,
	type CalculatorType,
} from '@root/scripts/pricing/calc-analytics';
import { createRenderScheduler } from '@root/scripts/pricing/render-scheduler';
import { mobileAppSetupPayment, ONE_TIME_NOTE, oneTimePaymentsHtml, oneTimePaymentsText, totalLabel, type OneTimePayment } from '@root/scripts/pricing/one-time-fee';
import { MOBILE_APP_SERVICE_SETUP_SUMMARY } from '@data/pricing/mobile-app-service';
import { bindModalDialog } from '@util/modal-dialog';

declare function sliderProgress(slider: HTMLInputElement): void;
declare function initTickMarks(container: HTMLElement): void;
declare function initAllSliders(root?: HTMLElement | Document): void;

// ═══════════════════════════════════════════
// PRIVATE CLOUD CALCULATOR — Full port
// ═══════════════════════════════════════════

const PLANS_DATA = {
	enterpriseBytesPerDataPoint: 36,
	extraStorageCostPerGB: 0.5,
	mobileApp: 99,
	mobileAppSetup: 1000,
	plans: [
		{ name: 'Launch', price: 1499, includedDevices: 5000, maxMsgPerMin: 50000, storage: 512, extraDevicePrice: 0.1, database: 'NoSQL', replicationFactor: 3, bytesPerDataPoint: 30, devQaExtraInstancePrice: 300, edgeMonthPrice: 249, edgeInstancesIncluded: 10, extraEdgePrice: 39, trendzMonthPrice: 449, trendzExtraDevicePrice: 0.03 },
		{ name: 'Growth', price: 2199, includedDevices: 25000, maxMsgPerMin: 100000, storage: 1024, extraDevicePrice: 0.09, database: 'NoSQL', replicationFactor: 3, bytesPerDataPoint: 30, devQaExtraInstancePrice: 300, edgeMonthPrice: 379, edgeInstancesIncluded: 20, extraEdgePrice: 39, trendzMonthPrice: 659, trendzExtraDevicePrice: 0.03 },
		{ name: 'Scale', price: 3999, includedDevices: 50000, maxMsgPerMin: 500000, storage: 2048, extraDevicePrice: 0.08, database: 'NoSQL', replicationFactor: 3, bytesPerDataPoint: 30, devQaExtraInstancePrice: 300, edgeMonthPrice: 679, edgeInstancesIncluded: 30, extraEdgePrice: 39, trendzMonthPrice: 1199, trendzExtraDevicePrice: 0.03 },
	],
};

const SLIDER_BP = 100000;
const SLIDER_MAX = 120000;
const REAL_MAX = 400000;
const sliderToReal = (v: number) => v <= SLIDER_BP ? v : Math.round(SLIDER_BP + (v - SLIDER_BP) * ((REAL_MAX - SLIDER_BP) / (SLIDER_MAX - SLIDER_BP)));
const realToSlider = (v: number) => v <= SLIDER_BP ? v : SLIDER_BP + (v - SLIDER_BP) * ((SLIDER_MAX - SLIDER_BP) / (REAL_MAX - SLIDER_BP));

const fmtC = (n: number) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/,/g, ' ');
const fmtN = (n: number, d = 0) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/,/g, ' ');

/** The charges paid once, for the block under the monthly total. `ab` is a result's add-on breakdown. */
function oneTimePayments(ab: any, tipHtml?: string): OneTimePayment[] {
	if (!ab.mobile) return [];
	return [mobileAppSetupPayment(ab.mobile.apps, fmtC(ab.mobile.setup), fmtC(PLANS_DATA.mobileAppSetup), fmtN(ab.mobile.apps), tipHtml)];
}

const TICK_NUMS = [0, 5000, 25000, 50000, 100000, SLIDER_MAX];
const TICK_LABELS = ['1', '5K', '25K', '50K', '100K', '∞'];

// Tabler `tabler:infinity` icon inlined — this function runs in the browser
// at slider-init time so it can't use Astro's <Icon> component.
const INFINITY_ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.828 9.172a4 4 0 1 0 0 5.656a10 10 0 0 0 2.172 -2.828a10 10 0 0 1 2.172 -2.828a4 4 0 1 1 0 5.656a10 10 0 0 1 -2.172 -2.828a10 10 0 0 0 -2.172 -2.828"/></svg>';

function buildTicks() {
	return TICK_NUMS.map((v, i) => {
		const isInfinity = TICK_LABELS[i] === '∞';
		const content = isInfinity ? INFINITY_ICON : TICK_LABELS[i];
		return `<span class="calc-tick" data-val="${v}"><span class="calc-tick-line"></span><span class="calc-tick-label${isInfinity ? ' infinity' : ''}">${content}</span></span>`;
	}).join('');
}

let nextProfileId = 1;

interface ProfileData {
	id: number;
	devices: number;
	messages: number;
	messageUnit: string;
	dataPoints: number;
	retention: number;
}

const state = {
	isAdvanced: false,
	billingPeriod: 'monthly' as 'monthly' | 'annual',
	profiles: [] as ProfileData[],
	addons: {
		edge: { on: false, count: 10 },
		trendz: { on: false },
		mobile: { on: false, count: 1 },
		devqa: { on: false, count: 1 },
	},
	currentPlan: null as any,
	clipboardMsg: '',
};

const CALC_TYPE: CalculatorType = 'tb_pc';

// Last settled total + plan, captured wherever sendPcGTM is called, so the
// footer CTA click reports the value showing at click time.
let lastTotal: number | null = null;
let lastPlan = '';

const calcAnalytics = makeInteractionPusher(CALC_TYPE);
function sendPcGTM(total: number | null) {
	const inp = pcGetInputs?.();
	if (!inp) return;
	const gtm: Record<string, any> = {
		event: 'calculator_interaction',
		calculator_devices: inp.totalDevices,
		calculator_plan: lastPlan,
		calculator_instances: null,
		calculator_addon_dev_area: state.addons.devqa.on,
		calculator_addon_trendz_bot_area: state.addons.trendz.on,
		calculator_addon_bot_area: state.addons.edge.on,
		calculator_extra_storage_cost: null,
		calculator_total: total,
		calculator_profile_count: state.profiles.length,
		calculator_profile_truncated: state.profiles.length > 10,
	};
	if (state.currentPlan) {
		const plan = state.currentPlan;
		const storageGB = inp.profiles.reduce((acc: number, p: any) => {
			const retMin = p.retention * 30 * 24 * 60;
			return acc + (plan.bytesPerDataPoint * retMin * p.dataPointsPerMinute * plan.replicationFactor) / 1073741824;
		}, 0);
		const extraStorageGB = Math.max(0, storageGB - plan.storage);
		gtm.calculator_extra_storage_cost = extraStorageGB * PLANS_DATA.extraStorageCostPerGB;
	}
	for (let i = 0; i <= 9; i++) gtm[`calculator_profile_${i}_json`] = null;
	state.profiles.forEach((p: any, i: number) => {
		if (i > 9) return;
		gtm[`calculator_profile_${i}_json`] = JSON.stringify({
			devices: p.devices || 0,
			msgs: p.messages || 0,
			unit: (p.messageUnit || 'minute').charAt(0),
			points: p.dataPoints || 0,
			retention: p.retention || 0,
		});
	});
	calcAnalytics.push(gtm);
}

let pcGetInputs: (() => any) | null = null;
let openImpl: (() => void) | null = null;

export function initTbPcCalc() {
	if (openImpl) return;
	const modal = document.getElementById('tb-pc-calc');
	if (!(modal instanceof HTMLDialogElement)) return;
	const $ = (sel: string) => modal.querySelector(sel) as HTMLElement;
	const $$ = (sel: string) => Array.from(modal.querySelectorAll(sel)) as HTMLElement[];
	const container = $('#pc-profiles-container');
	const results = $('[data-calc-results]');
	const footer = $('[data-calc-footer]');
	const toggles = {
		edge: $('#pc-edge-toggle') as HTMLInputElement,
		trendz: $('#pc-trendz-toggle') as HTMLInputElement,
		mobile: $('#pc-mobile-toggle') as HTMLInputElement,
		devqa: $('#pc-devqa-toggle') as HTMLInputElement,
	};
	const cards = { edge: $('#pc-edge-card'), trendz: $('#pc-trendz-card'), mobile: $('#pc-mobile-card'), devqa: $('#pc-devqa-card') };
	const edgeCounter = $('#pc-edge-counter');
	const devqaCounter = $('#pc-devqa-counter');
	const mobileCounter = $('#pc-mobile-counter');
	const mobileCountInput = $('#pc-mobile-count') as HTMLInputElement;
	const mobileStepper = $('#pc-mobile-stepper');
	const mobileDecBtn = mobileStepper.querySelector('[data-action="decrement"]') as HTMLButtonElement;
	const edgeCountInput = $('#pc-edge-count') as HTMLInputElement;
	const devCountInput = $('#pc-dev-count') as HTMLInputElement;
	const edgeIncludedEl = $('#pc-edge-included');
	const edgeStepper = $('#pc-edge-stepper');
	const devStepper = $('#pc-dev-stepper');
	const edgeDecBtn = edgeStepper.querySelector('[data-action="decrement"]') as HTMLButtonElement;
	const devDecBtn = devStepper.querySelector('[data-action="decrement"]') as HTMLButtonElement;

	// ─── Create profile HTML ───
	function createProfileEl(p: ProfileData): HTMLElement {
		const div = document.createElement('div');
		div.className = 'calc-profile' + (state.isAdvanced ? ' advanced' : '');
		div.dataset.profileId = String(p.id);
		div.innerHTML = `
			<h3 class="calc-profile-title">Device profile</h3>
			<button type="button" class="calc-profile-remove"><svg viewBox="0 0 14 14" width="12" height="12"><path d="M1 1l12 12M13 1L1 13" stroke="currentColor" stroke-width="2"/></svg></button>
			<div class="calc-input-group">
				<div class="calc-input-row">
					<label class="calc-label">Number of Devices <span class="calc-tooltip"><svg viewBox="0 0 24 24" width="12" height="12" data-icon><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0-18 0m9-3h.01"/><path d="M11 12h1v4h1"/></g></svg><span class="calc-tooltip-text"><span class="calc-tooltip-arrow"></span><span class="calc-tooltip-body">The total number of IoT devices that will connect to ThingsBoard</span></span></span></label>
					<input type="number" value="${p.devices}" min="0" class="calc-number-input" data-input="devices" />
				</div>
				<div class="calc-slider-container">
					<input type="range" min="0" max="${SLIDER_MAX}" step="100" value="${realToSlider(p.devices)}" class="calc-slider" data-slider="devices" />
					<div class="calc-tick-marks">${buildTicks()}</div>
				</div>
			</div>
			<div class="calc-input-group">
				<div class="calc-input-row">
					<label class="calc-label">Messages per Device <span class="calc-tooltip"><svg viewBox="0 0 24 24" width="12" height="12" data-icon><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0-18 0m9-3h.01"/><path d="M11 12h1v4h1"/></g></svg><span class="calc-tooltip-text"><span class="calc-tooltip-arrow"></span><span class="calc-tooltip-body">How many messages each device sends in the selected time period</span></span></span></label>
					<div class="calc-input-combo">
						<select class="calc-select-input" data-select="messageUnit">
							<option value="minute"${p.messageUnit === 'minute' ? ' selected' : ''}>Per minute</option>
							<option value="hour"${p.messageUnit === 'hour' ? ' selected' : ''}>Per hour</option>
							<option value="day"${p.messageUnit === 'day' ? ' selected' : ''}>Per day</option>
						</select>
						<div class="calc-stepper"><button type="button" class="calc-stepper-btn" data-action="decrement" data-field="messages">&minus;</button><input type="number" class="calc-stepper-input" value="${p.messages}" min="1" data-input="messages" /><button type="button" class="calc-stepper-btn" data-action="increment" data-field="messages">+</button></div>
					</div>
				</div>
			</div>
			<div class="calc-input-group">
				<div class="calc-input-row">
					<label class="calc-label">Data Points per Message <span class="calc-tooltip"><svg viewBox="0 0 24 24" width="12" height="12" data-icon><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0-18 0m9-3h.01"/><path d="M11 12h1v4h1"/></g></svg><span class="calc-tooltip-text"><span class="calc-tooltip-arrow"></span><span class="calc-tooltip-body">How many data points are included in each message</span></span></span></label>
					<div class="calc-input-combo">
						<button type="button" class="calc-payload-btn" data-payload-btn="${p.id}" aria-haspopup="dialog">Submit payload</button>
						<div class="calc-stepper"><button type="button" class="calc-stepper-btn" data-action="decrement" data-field="dataPoints">&minus;</button><input type="number" class="calc-stepper-input" value="${p.dataPoints}" min="1" data-input="dataPoints" /><button type="button" class="calc-stepper-btn" data-action="increment" data-field="dataPoints">+</button></div>
					</div>
				</div>
			</div>
			<div class="calc-input-group">
				<div class="calc-input-row">
					<label class="calc-label">Data Retention (Months) <span class="calc-tooltip"><svg viewBox="0 0 24 24" width="12" height="12" data-icon><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0-18 0m9-3h.01"/><path d="M11 12h1v4h1"/></g></svg><span class="calc-tooltip-text"><span class="calc-tooltip-arrow"></span><span class="calc-tooltip-body">How long you need to store your data</span></span></span></label>
					<div class="calc-input-combo"><div class="calc-row-spacer"></div><div class="calc-stepper"><button type="button" class="calc-stepper-btn" data-action="decrement" data-field="retention">&minus;</button><input type="number" class="calc-stepper-input" value="${p.retention}" min="1" max="1200" data-input="retention" /><button type="button" class="calc-stepper-btn" data-action="increment" data-field="retention">+</button></div></div>
				</div>
			</div>
		`;
		return div;
	}

	// ─── Add profile button (single, always at bottom) ───
	const addProfileBtn = document.createElement('div');
	addProfileBtn.className = 'calc-add-profile';
	addProfileBtn.innerHTML = '<span class="calc-add-icon"><svg viewBox="0 0 24 24" width="12" height="12"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg></span>';
	container.after(addProfileBtn);

	addProfileBtn.addEventListener('click', () => {
		addProfile(false);
	});

	function addProfile(init = false) {
		const id = nextProfileId++;
		const p: ProfileData = { id, devices: 5000, messages: 1, messageUnit: 'hour', dataPoints: 3, retention: 12 };
		state.profiles.push(p);
		const el = createProfileEl(p);
		container.appendChild(el);

		el.querySelector('.calc-slider')?.dispatchEvent(new Event('input'));
		bindProfileEvents(el, p);
		updateProfileUI();
		if (!init) scheduleCalculate();
	}

	function removeProfile(id: number) {
		const idx = state.profiles.findIndex(p => p.id === id);
		if (idx === -1 || state.profiles.length <= 1) return;
		state.profiles.splice(idx, 1);
		const el = container.querySelector(`[data-profile-id="${id}"]`);
		el?.remove();
		updateProfileUI();
		scheduleCalculate();
	}

	function updateProfileUI() {
		container.querySelectorAll('.calc-profile').forEach((el, i) => {
			const title = el.querySelector('.calc-profile-title') as HTMLElement;
			if (title) title.textContent = `Device profile ${i + 1}`;
		});
		addProfileBtn.classList.toggle('visible', state.isAdvanced);
		container.querySelectorAll('.calc-profile').forEach(el => {
			el.classList.toggle('advanced', state.isAdvanced);
			const rmBtn = el.querySelector('.calc-profile-remove') as HTMLElement;
			if (rmBtn) rmBtn.style.display = (state.isAdvanced && state.profiles.length > 1) ? 'flex' : 'none';
		});
	}

	function bindProfileEvents(el: HTMLElement, p: ProfileData) {
		const slider = el.querySelector('[data-slider="devices"]') as HTMLInputElement;
		const devInput = el.querySelector('[data-input="devices"]') as HTMLInputElement;
		const msgSelect = el.querySelector('[data-select="messageUnit"]') as HTMLSelectElement;

		slider?.addEventListener('input', () => {
			p.devices = sliderToReal(Number(slider.value));
			devInput.value = String(p.devices);
			sliderProgress(slider);
			scheduleCalculate();
		});

		devInput?.addEventListener('input', () => {
			const v = Number(devInput.value);
			if (!isNaN(v) && v >= 0) { p.devices = v; slider.value = String(Math.min(SLIDER_MAX, realToSlider(Math.min(REAL_MAX, v)))); sliderProgress(slider); scheduleCalculate(); }
		});
		devInput?.addEventListener('blur', () => {
			const prev = p.devices;
			p.devices = Math.max(0, Number(devInput.value) || 0);
			devInput.value = String(p.devices);
			slider.value = String(Math.min(SLIDER_MAX, realToSlider(Math.min(REAL_MAX, p.devices))));
			sliderProgress(slider);
			commitCalculate(p.devices !== prev);
		});

		msgSelect?.addEventListener('change', () => { p.messageUnit = msgSelect.value; scheduleCalculate(); });

		el.querySelectorAll('[data-input]').forEach(input => {
			if ((input as HTMLInputElement).dataset.input === 'devices') return;
			input.addEventListener('input', () => {
				const field = (input as HTMLInputElement).dataset.input!;
				const v = Number((input as HTMLInputElement).value);
				if (!isNaN(v) && v >= 1) { (p as any)[field] = v; scheduleCalculate(); }
			});
			input.addEventListener('blur', () => {
				const field = (input as HTMLInputElement).dataset.input!;
				const prev = (p as any)[field];
				(p as any)[field] = Math.max(1, Number((input as HTMLInputElement).value) || 1);
				(input as HTMLInputElement).value = String((p as any)[field]);
				commitCalculate((p as any)[field] !== prev);
			});
		});

		el.querySelectorAll('.calc-stepper-btn').forEach(btn => {
			btn.addEventListener('click', () => {
				if ((btn as HTMLButtonElement).disabled) return;
				const field = (btn as HTMLElement).dataset.field!;
				const input = el.querySelector(`[data-input="${field}"]`) as HTMLInputElement;
				const min = Number(input.min) || 1;
				let v = Number(input.value) || 1;
				v = (btn as HTMLElement).dataset.action === 'increment' ? v + 1 : Math.max(min, v - 1);
				input.value = String(v);
				(p as any)[field] = v;
				const stepper = btn.closest('.calc-stepper')!;
				(stepper.querySelector('[data-action="decrement"]') as HTMLButtonElement).disabled = v <= min;
				scheduleCalculate();
			});
		});

		el.querySelector('.calc-profile-remove')?.addEventListener('click', () => removeProfile(p.id));
		el.querySelector('[data-payload-btn]')?.addEventListener('click', () => openPayloadModal(p.id));

		sliderProgress(slider);

		el.querySelectorAll('.calc-stepper').forEach(stepper => {
			const input = stepper.querySelector('input[type="number"]') as HTMLInputElement;
			const min = Number(input.min) || 1;
			const val = Number(input.value) || 1;
			(stepper.querySelector('[data-action="decrement"]') as HTMLButtonElement).disabled = val <= min;
		});

		requestAnimationFrame(() => {
			const sliderContainer = el.querySelector('.calc-slider-container') as HTMLElement | null;
			if (sliderContainer) initTickMarks(sliderContainer);
		});
	}

	// ─── Payload modal ───
	const payloadModal = document.getElementById('pc-payload-modal') as HTMLDialogElement;
	const payloadDialog = bindModalDialog(payloadModal);
	const jsonInput = document.getElementById('pc-json-input') as HTMLTextAreaElement;
	const jsonError = document.getElementById('pc-json-error') as HTMLElement;
	const jsonDpCount = document.getElementById('pc-json-dp-count') as HTMLElement;
	let payloadTargetProfileId = 0;

	function openPayloadModal(profileId: number) {
		payloadTargetProfileId = profileId;
		jsonInput.value = '';
		jsonError.textContent = '';
		jsonDpCount.textContent = '0';
		payloadDialog.open();
	}

	function closePayloadModal() {
		payloadDialog.close();
	}

	jsonInput?.addEventListener('input', () => {
		const v = jsonInput.value.trim();
		jsonError.textContent = '';
		jsonInput.classList.remove('error');
		if (!v) { jsonDpCount.textContent = '0'; return; }
		try {
			const parsed = JSON.parse(v);
			if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
				jsonDpCount.textContent = String(Object.keys(parsed).length);
			} else {
				jsonDpCount.textContent = '0';
				jsonError.textContent = 'Please enter a valid JSON object.';
			}
		} catch {
			jsonDpCount.textContent = '0';
			jsonError.textContent = 'Please enter a valid JSON object.';
			jsonInput.classList.add('error');
		}
	});

	document.getElementById('pc-apply-payload')?.addEventListener('click', () => {
		const count = Number(jsonDpCount.textContent);
		if (!count || jsonError.textContent) return;
		const p = state.profiles.find(pr => pr.id === payloadTargetProfileId);
		if (!p) return;
		p.dataPoints = count;
		const el = container.querySelector(`[data-profile-id="${payloadTargetProfileId}"]`);
		const inp = el?.querySelector('[data-input="dataPoints"]') as HTMLInputElement | null;
		if (inp) inp.value = String(count);
		closePayloadModal();
		scheduleCalculate();
	});

	document.getElementById('pc-payload-close')?.addEventListener('click', closePayloadModal);

	// ─── Mode toggle ───
	$$('.calc-mode-btn').forEach(btn => {
		btn.addEventListener('click', () => {
			const adv = (btn as HTMLElement).dataset.mode === 'advanced';
			state.isAdvanced = adv;
			$$('.calc-mode-btn').forEach(b => {
				const isActive = (b as HTMLElement).dataset.mode === (adv ? 'advanced' : 'basic');
				b.classList.toggle('active', isActive);
				b.setAttribute('aria-pressed', String(isActive));
			});
			if (!adv && state.profiles.length > 1) {
				const first = { ...state.profiles[0] };
				container.innerHTML = '';
				state.profiles = [];
				nextProfileId = 1;
				addProfile(true);
				const p = state.profiles[0];
				Object.assign(p, { devices: first.devices, messages: first.messages, messageUnit: first.messageUnit, dataPoints: first.dataPoints, retention: first.retention });
				const el = container.querySelector(`[data-profile-id="${p.id}"]`);
				if (el) {
					(el.querySelector('[data-input="devices"]') as HTMLInputElement).value = String(p.devices);
					(el.querySelector('[data-slider="devices"]') as HTMLInputElement).value = String(realToSlider(p.devices));
					(el.querySelector('[data-input="messages"]') as HTMLInputElement).value = String(p.messages);
					(el.querySelector('[data-select="messageUnit"]') as HTMLSelectElement).value = p.messageUnit;
					(el.querySelector('[data-input="dataPoints"]') as HTMLInputElement).value = String(p.dataPoints);
					(el.querySelector('[data-input="retention"]') as HTMLInputElement).value = String(p.retention);
					sliderProgress(el.querySelector('[data-slider="devices"]') as HTMLInputElement);
				}
			}
			updateProfileUI();
			scheduleCalculate();
		});
	});

	// ─── Addon toggles ───
	function handleAddon(key: string, on: boolean) {
		(state.addons as any)[key].on = on;
		cards[key as keyof typeof cards].classList.toggle('active', on);
		if (key === 'edge') {
			edgeCounter.classList.toggle('hidden', !on);
			if (on) {
				const plan = renderedPlan();
				state.addons.edge.count = Math.max(state.addons.edge.count, plan.edgeInstancesIncluded);
				edgeCountInput.value = String(state.addons.edge.count);
			}
		}
		if (key === 'devqa') {
			devqaCounter.classList.toggle('hidden', !on);
			if (on) { state.addons.devqa.count = 1; devCountInput.value = '1'; }
		}
		if (key === 'mobile') {
			mobileCounter.classList.toggle('hidden', !on);
			if (on) { state.addons.mobile.count = 1; mobileCountInput.value = '1'; mobileDecBtn.disabled = true; }
		}
		scheduleCalculate();
	}

	(['edge', 'trendz', 'mobile', 'devqa'] as const).forEach(key => {
		toggles[key].addEventListener('change', () => handleAddon(key, toggles[key].checked));
	});

	// Edge stepper
	edgeStepper.querySelectorAll('.calc-stepper-btn').forEach(btn => {
		btn.addEventListener('click', () => {
			if ((btn as HTMLButtonElement).disabled) return;
			const plan = renderedPlan();
			const min = plan.edgeInstancesIncluded;
			state.addons.edge.count = (btn as HTMLElement).dataset.action === 'increment' ? state.addons.edge.count + 1 : Math.max(min, state.addons.edge.count - 1);
			edgeCountInput.value = String(state.addons.edge.count);
			edgeDecBtn.disabled = state.addons.edge.count <= min;
			scheduleCalculate();
		});
	});
	edgeCountInput.addEventListener('input', () => { const v = parseInt(edgeCountInput.value); if (!isNaN(v) && v >= 1) { state.addons.edge.count = v; scheduleCalculate(); } });
	edgeCountInput.addEventListener('blur', () => { const plan = renderedPlan(); const min = plan.edgeInstancesIncluded; const prev = state.addons.edge.count; const v = Math.max(min, parseInt(edgeCountInput.value) || min); state.addons.edge.count = v; edgeCountInput.value = String(v); edgeDecBtn.disabled = v <= min; commitCalculate(v !== prev); });

	// DevQA stepper
	devStepper.querySelectorAll('.calc-stepper-btn').forEach(btn => {
		btn.addEventListener('click', () => {
			if ((btn as HTMLButtonElement).disabled) return;
			state.addons.devqa.count = (btn as HTMLElement).dataset.action === 'increment' ? state.addons.devqa.count + 1 : Math.max(1, state.addons.devqa.count - 1);
			devCountInput.value = String(state.addons.devqa.count);
			devDecBtn.disabled = state.addons.devqa.count <= 1;
			scheduleCalculate();
		});
	});
	devCountInput.addEventListener('input', () => { const v = parseInt(devCountInput.value); if (!isNaN(v) && v >= 1) { state.addons.devqa.count = v; scheduleCalculate(); } });
	devCountInput.addEventListener('blur', () => { const prev = state.addons.devqa.count; const v = Math.max(1, parseInt(devCountInput.value) || 1); state.addons.devqa.count = v; devCountInput.value = String(v); devDecBtn.disabled = v <= 1; commitCalculate(v !== prev); });

	// Mobile app stepper: one white-labeled app per brand, each with its own monthly fee and setup fee.
	mobileStepper.querySelectorAll('.calc-stepper-btn').forEach(btn => {
		btn.addEventListener('click', () => {
			if ((btn as HTMLButtonElement).disabled) return;
			state.addons.mobile.count = (btn as HTMLElement).dataset.action === 'increment' ? state.addons.mobile.count + 1 : Math.max(1, state.addons.mobile.count - 1);
			mobileCountInput.value = String(state.addons.mobile.count);
			mobileDecBtn.disabled = state.addons.mobile.count <= 1;
			scheduleCalculate();
		});
	});
	mobileCountInput.addEventListener('input', () => { const v = parseInt(mobileCountInput.value); if (!isNaN(v) && v >= 1) { state.addons.mobile.count = v; mobileDecBtn.disabled = v <= 1; scheduleCalculate(); } });
	mobileCountInput.addEventListener('blur', () => { const prev = state.addons.mobile.count; const v = Math.max(1, parseInt(mobileCountInput.value) || 1); state.addons.mobile.count = v; mobileCountInput.value = String(v); mobileDecBtn.disabled = v <= 1; commitCalculate(v !== prev); });

	// ═══════════════════════════════════════════
	// CALCULATION
	// ═══════════════════════════════════════════

	function getInputs() {
		let totalDP = 0, totalDevices = 0;
		const profiles = state.profiles.map(p => {
			let mpm = p.messages;
			if (p.messageUnit === 'hour') mpm /= 60;
			else if (p.messageUnit === 'day') mpm /= 1440;
			const dp = p.devices * mpm * p.dataPoints;
			totalDP += dp;
			totalDevices += p.devices;
			return { ...p, messagesPerMinute: mpm, dataPointsPerMinute: dp };
		});
		return { profiles, totalDP, totalDevices, addons: state.addons };
	}
	pcGetInputs = getInputs;

	// Results renders are batched to one per frame; the rules live in render-scheduler.ts.
	const {
		schedule: scheduleCalculate,
		commit: commitCalculate,
		flush: flushCalculate,
		cancel: cancelQueuedCalculate,
	} = createRenderScheduler(() => calculate());

	// The plan the last render chose, which sizes the Edge add-on. A queued
	// render may switch it, so it is flushed first.
	function renderedPlan() {
		flushCalculate();
		return state.currentPlan || PLANS_DATA.plans[0];
	}

	function calculate(opts?: { track?: boolean }) {
		cancelQueuedCalculate();
		const track = opts?.track !== false;
		const inp = getInputs();
		const matching = PLANS_DATA.plans.filter(p => inp.totalDP <= p.maxMsgPerMin);

		if (matching.length === 0) {
			displayEnterprise(inp);
			lastTotal = null;
			lastPlan = 'Enterprise';
			if (track) sendPcGTM(null);
			return;
		}

		const planResults = matching.map(plan => {
			const extraDev = Math.max(0, inp.totalDevices - plan.includedDevices);
			const extraDevCost = extraDev * plan.extraDevicePrice;

			const storageGB = inp.profiles.reduce((acc, p) => {
				const retMin = p.retention * 30 * 24 * 60;
				return acc + (plan.bytesPerDataPoint * retMin * p.dataPointsPerMinute * plan.replicationFactor) / 1073741824;
			}, 0);
			const extraStorageGB = Math.max(0, storageGB - plan.storage);
			const extraStorageCost = extraStorageGB * PLANS_DATA.extraStorageCostPerGB;

			let addonsCost = 0;
			const ab: any = {};

			if (inp.addons.edge.on) {
				const extra = Math.max(0, inp.addons.edge.count - plan.edgeInstancesIncluded);
				const cost = plan.edgeMonthPrice + extra * plan.extraEdgePrice;
				addonsCost += cost;
				ab.edge = { base: plan.edgeMonthPrice, included: plan.edgeInstancesIncluded, total: inp.addons.edge.count, extra, extraCost: extra * plan.extraEdgePrice, cost };
			}
			if (inp.addons.trendz.on) {
				const trendzExtra = extraDev * plan.trendzExtraDevicePrice;
				const cost = plan.trendzMonthPrice + trendzExtra;
				addonsCost += cost;
				ab.trendz = { base: plan.trendzMonthPrice, includedDev: plan.includedDevices, extraDev, extraCost: trendzExtra, cost };
			}
			if (inp.addons.mobile.on) {
				const apps = inp.addons.mobile.count;
				const cost = apps * PLANS_DATA.mobileApp;
				addonsCost += cost;
				ab.mobile = { apps, cost, setup: apps * PLANS_DATA.mobileAppSetup };
			}
			if (inp.addons.devqa.on) {
				const cost = inp.addons.devqa.count * plan.devQaExtraInstancePrice;
				addonsCost += cost;
				ab.devqa = { instances: inp.addons.devqa.count, perInstance: plan.devQaExtraInstancePrice, cost };
			}

			return { plan, extraDev, extraDevCost, storageGB, extraStorageGB, extraStorageCost, addonsCost, ab, total: plan.price + extraDevCost + extraStorageCost + addonsCost, dp: inp.totalDP };
		});

		const best = planResults.reduce((a, b) => a.total < b.total ? a : b);

		if (state.currentPlan?.name !== best.plan.name) {
			edgeIncludedEl.textContent = String(best.plan.edgeInstancesIncluded);
			if (state.addons.edge.on && state.addons.edge.count < best.plan.edgeInstancesIncluded) {
				state.addons.edge.count = best.plan.edgeInstancesIncluded;
				edgeCountInput.value = String(state.addons.edge.count);
				// Raising the count to the included one leaves extra and cost as
				// they were; only the count the clipboard and Contact Us report moves.
				if (best.ab.edge) best.ab.edge.total = state.addons.edge.count;
			}
			edgeDecBtn.disabled = state.addons.edge.count <= best.plan.edgeInstancesIncluded;
		}
		state.currentPlan = best.plan;

		if (best.total > 10000) {
			displayEnterprise(inp);
			lastTotal = null;
			lastPlan = 'Enterprise';
			if (track) sendPcGTM(null);
			return;
		}

		const isAnnual = state.billingPeriod === 'annual';
		const finalTotal = isAnnual ? best.total * 0.9 : best.total;
		displayResults(best, inp);
		lastTotal = finalTotal;
		lastPlan = best.plan.name;
		if (track) sendPcGTM(finalTotal);
	}

	function displayResults(r: any, inp: any) {
		const isAnnual = state.billingPeriod === 'annual';
		const finalTotal = isAnnual ? r.total * 0.9 : r.total;
		const plan = r.plan;

		let html = `<div class="calc-optimal-plan"><span class="calc-optimal-label">Optimal plan:</span><span class="calc-optimal-value">${plan.name}</span></div>`;

		let storeTip = 'Storage is calculated for each profile based on data points and retention, then summed up.';
		inp.profiles.forEach((p: any, i: number) => {
			const retMin = p.retention * 30 * 24 * 60;
			const s = (plan.bytesPerDataPoint * retMin * p.dataPointsPerMinute * plan.replicationFactor) / 1073741824;
			storeTip += `<br>Profile ${i + 1}: ${fmtN(s, 2)} GB`;
		});

		html += `<div class="calc-section" data-section="plan"><div class="calc-section-header"><span class="calc-section-title">${plan.name}</span><span class="calc-section-price">${fmtC(plan.price)}${tip('Base plan price')}</span></div><div class="calc-section-body">`;
		html += row('Included Devices', fmtN(plan.includedDevices));
		html += row('Data Points Rate', `${fmtN(Math.round(r.dp))} points/min`, 'The rate at which your devices generate data points that need to be processed and stored.');
		html += row('Time-Series Database', plan.database, 'NoSQL (Cassandra) with a replication factor of 3 to store time-series data. Cassandra storage is more efficient — each data point occupies on average five times less space before replication.');
		html += row('Included Storage', `${fmtN(plan.storage)} GB`, `Storage included in the ${plan.name} plan.`);
		html += row('White Labeling', '<span class="calc-result-badge">Enabled</span>');
		html += row('Extra Devices', fmtN(r.extraDev), 'Devices beyond what’s included in your plan.');
		if (r.extraDevCost > 0) html += row('Extra Device Cost', fmtC(r.extraDevCost), `${fmtC(r.extraDevCost)} = ${fmtN(r.extraDev)} extra devices × $${plan.extraDevicePrice}/device`);
		html += row('Storage Used', `${fmtN(r.storageGB, 2)} GB`, storeTip);
		html += row('Extra Storage', `${fmtN(r.extraStorageGB, 2)} GB`, `${fmtN(r.extraStorageGB, 2)} GB = ${fmtN(r.storageGB, 2)} GB used − ${fmtN(plan.storage)} GB included`);
		if (r.extraStorageCost > 0) html += row('Extra Storage Cost', fmtC(r.extraStorageCost), `${fmtC(r.extraStorageCost)} = ${fmtN(r.extraStorageGB, 2)} GB × $${PLANS_DATA.extraStorageCostPerGB}/GB`);
		html += `</div></div>`;

		html += `<div class="calc-addons-divider">Add-ons</div>`;
		html += addonSection('Edge Computing', 'edge', r.ab.edge, plan.edgeMonthPrice, 'Edge Computing add-on total', () => {
			if (!r.ab.edge) return '';
			const e = r.ab.edge;
			return row('Add-on Base Price', fmtC(e.base), 'Monthly base price for Edge Computing') + row('Included Edges', fmtN(e.included), 'Edge instances included with this plan') + row('Extra Edges', fmtN(e.extra), 'Additional edge instances beyond included') + row('Extra Edges Cost', fmtC(e.extraCost), `${fmtN(e.extra)} × ${fmtC(plan.extraEdgePrice)}`);
		});
		html += addonSection('Trendz Analytics', 'trendz', r.ab.trendz, plan.trendzMonthPrice, 'Trendz Analytics add-on total', () => {
			if (!r.ab.trendz) return '';
			const t = r.ab.trendz;
			return row('Add-on Base Price', fmtN(t.base), 'Monthly base price for Trendz Analytics') + row('Included Devices', fmtN(t.includedDev), 'Devices included with this plan') + row('Extra Devices', fmtN(t.extraDev), 'Devices beyond plan’s included count') + row('Extra Devices Cost', fmtC(t.extraCost), `${fmtN(t.extraDev)} × ${fmtC(plan.trendzExtraDevicePrice)}`);
		});
		html += addonSection('White-labeled Mobile App', 'mobile', r.ab.mobile, PLANS_DATA.mobileApp, 'White-labeled Mobile App add-on total', () => {
			if (!r.ab.mobile) return '';
			const m = r.ab.mobile;
			return row('Add-on Base Price', fmtC(PLANS_DATA.mobileApp), 'Monthly base price per White-labeled Mobile App') + row('Mobile Apps', fmtN(m.apps), 'Number of branded apps we maintain');
		});
		html += addonSection('Dev & QA Instances', 'devqa', r.ab.devqa, plan.devQaExtraInstancePrice, 'Dev & QA Instances total', () => {
			if (!r.ab.devqa) return '';
			return row('Extra Instances', fmtN(r.ab.devqa.instances), 'Number of dev/QA instances') + row('Extra Instances Cost', fmtC(r.ab.devqa.cost), `${fmtN(r.ab.devqa.instances)} × ${fmtC(r.ab.devqa.perInstance)}`);
		});

		// The panel keeps its scroll position across the swap on its own. Saving
		// and restoring scrollTop around it forced two full layouts per render.
		results.innerHTML = html;

		if (!footer.querySelector('.calc-billing-row')) {
			footer.innerHTML = `
				<div class="calc-billing-row">
					<span class="calc-billing-label${!isAnnual ? ' active' : ''}" data-billing="monthly">Monthly</span>
					<label class="calc-toggle"><input type="checkbox" id="pc-bill-toggle" role="switch" aria-label="Toggle billing period"${isAnnual ? ' checked' : ''} /><span class="calc-toggle-track"></span></label>
					<span class="calc-billing-label${isAnnual ? ' active' : ''}" data-billing="annual">Annual <span class="calc-billing-save">(Save 10%)</span></span>
				</div>
				<div class="calc-total-row"><span class="calc-total-label">Total</span><span class="calc-total-amount">$0/month</span></div>
				<a class="calc-cta" href="/contact-us/" target="_blank" rel="noopener noreferrer">Contact Us</a>`;
			const toggle = footer.querySelector('#pc-bill-toggle') as HTMLInputElement;
			toggle?.addEventListener('change', () => { state.billingPeriod = toggle.checked ? 'annual' : 'monthly'; scheduleCalculate(); });
			footer.querySelectorAll('.calc-billing-label').forEach(l => {
				l.addEventListener('click', () => { state.billingPeriod = (l as HTMLElement).dataset.billing === 'annual' ? 'annual' : 'monthly'; const t = footer.querySelector('#pc-bill-toggle') as HTMLInputElement; if (t) t.checked = state.billingPeriod === 'annual'; scheduleCalculate(); });
			});
		}

		footer.querySelectorAll('.calc-billing-label').forEach(l => {
			const isMo = (l as HTMLElement).dataset.billing === 'monthly';
			l.classList.toggle('active', isMo ? !isAnnual : isAnnual);
		});

		const totalParts = [`${fmtC(plan.price)} (base plan)`];
		if (r.extraDevCost > 0) totalParts.push(`${fmtC(r.extraDevCost)} (extra devices)`);
		if (r.extraStorageCost > 0) totalParts.push(`${fmtC(r.extraStorageCost)} (extra storage)`);
		if (r.ab.edge) totalParts.push(`${fmtC(r.ab.edge.cost)} (Edge)`);
		if (r.ab.trendz) totalParts.push(`${fmtC(r.ab.trendz.cost)} (Trendz)`);
		if (r.ab.mobile) totalParts.push(`${fmtC(r.ab.mobile.cost)} (Mobile App)`);
		if (r.ab.devqa) totalParts.push(`${fmtC(r.ab.devqa.cost)} (Dev & QA)`);
		let totalTip = totalParts.join(' + ');
		if (isAnnual) totalTip = `(${totalTip}) − 10% Annual Discount`;

		const totalEl = footer.querySelector('.calc-total-row');
		const oneTime = oneTimePaymentsHtml(oneTimePayments(r.ab, tip(MOBILE_APP_SERVICE_SETUP_SUMMARY)), tip(ONE_TIME_NOTE));
		if (totalEl) totalEl.innerHTML = `<span class="calc-total-label">${totalLabel(!!oneTime)}</span><span class="calc-total-amount">${fmtC(finalTotal)}/month${tip(totalTip)}</span>`;
		// The footer is rendered once and patched, so the one-time line is replaced, not appended again.
		footer.querySelector('.calc-onetime')?.remove();
		if (totalEl && oneTime) totalEl.insertAdjacentHTML('afterend', oneTime);

		buildClipboard(r, inp, finalTotal);
	}

	function displayEnterprise(inp: any) {
		const totalStorage = inp.profiles.reduce((acc: number, p: any) => {
			const retMin = p.retention * 30 * 24 * 60;
			return acc + (PLANS_DATA.enterpriseBytesPerDataPoint * retMin * p.dataPointsPerMinute) / 1073741824;
		}, 0);

		let html = `<div class="calc-optimal-plan"><span class="calc-optimal-label">Enterprise Scale</span></div>`;
		html += `<p style="font-size:14px;color:var(--color-text-secondary);margin-bottom:16px;">You are building at an impressive scale.</p>`;
		html += row('Devices', fmtN(inp.totalDevices));
		html += row('Data Points Rate', `${fmtN(Math.round(inp.totalDP))} points/min`);
		html += row('Estimated Storage', `${fmtN(totalStorage, 2)} GB`);
		html += `<p class="calc-enterprise-msg">You have reached a tier where economies of scale apply. Let’s talk about aligning our pricing with your specific rollout schedule and volume requirements.</p>`;
		results.innerHTML = html;

		let msg = `Enterprise Request\n- Devices: ${fmtN(inp.totalDevices)}\n- Data Points Rate: ${fmtN(Math.round(inp.totalDP))} points/min\n- Estimated Storage: ${fmtN(totalStorage, 2)} GB`;
		if (state.addons.edge.on) msg += `\n- Edge Instances: ${fmtN(state.addons.edge.count)}`;
		if (state.addons.trendz.on) msg += `\n- Trendz Analytics: Enabled`;
		if (state.addons.mobile.on) msg += `\n- Mobile Apps: ${fmtN(state.addons.mobile.count)}`;
		if (state.addons.devqa.on) msg += `\n- Dev & QA Instances: ${fmtN(state.addons.devqa.count)}`;
		inp.profiles.forEach((p: any, i: number) => {
			msg += `\nProfile ${i + 1}: ${fmtN(p.devices)} devices, ${fmtN(p.messages)} msg/${p.messageUnit}, ${fmtN(p.dataPoints)} dp, ${fmtN(p.retention)} mo retention`;
		});
		state.clipboardMsg = msg;
		footer.innerHTML = `<a class="calc-cta" href="/contact-us/?subject=${encodeURIComponent('Private Cloud')}&message=${encodeURIComponent(msg)}" target="_blank" rel="noopener noreferrer">Get Enterprise Quote</a>`;
	}

	const infoSvg = '<svg viewBox="0 0 24 24" width="12" height="12" data-icon><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0-18 0m9-3h.01"/><path d="M11 12h1v4h1"/></g></svg>';

	function tip(text: string) {
		return ` <span class="calc-tooltip">${infoSvg}<span class="calc-tooltip-text"><span class="calc-tooltip-arrow"></span><span class="calc-tooltip-body">${text}</span></span></span>`;
	}

	function row(label: string, value: string, tooltip?: string) {
		const t = tooltip ? tip(tooltip) : '';
		return `<div class="calc-result-row"><span class="calc-row-label">${label}:</span><span class="calc-row-value">${value}${t}</span></div>`;
	}

	function addonSection(name: string, key: string, data: any, basePrice: number, priceTip: string, detailsFn: () => string) {
		if (data) {
			return `<div class="calc-addon-active"><div class="calc-addon-result"><span class="calc-addon-result-name">${name}</span><span class="calc-section-price">${fmtC(data.cost)}${tip(priceTip)}</span></div>${detailsFn()}</div>`;
		}
		return `<div class="calc-addon-result"><span class="calc-addon-result-name">${name}</span><button type="button" class="calc-addon-result-action" data-enable-addon="${key}">Add to plan (${fmtC(basePrice)})</button></div>`;
	}

	// Delegated handler for [data-enable-addon] buttons that the results
	// template re-renders on every calculate(). Bound once instead of
	// re-attached per button on every slider tick.
	results.addEventListener('click', (e) => {
		const btn = (e.target as HTMLElement)?.closest('[data-enable-addon]') as HTMLElement | null;
		if (!btn) return;
		const key = btn.dataset.enableAddon!;
		if (!(key in toggles)) return;
		(toggles as any)[key].checked = true;
		handleAddon(key, true);
	});

	function buildClipboard(r: any, inp: any, finalTotal: number) {
		const plan = r.plan;
		const isAnnual = state.billingPeriod === 'annual';
		const billingText = isAnnual ? 'Annual (10% discount applied)' : 'Monthly';

		let msg = `Optimal Plan: ${plan.name} (${fmtC(plan.price)})\n`;
		msg += `- Billing: ${billingText}\n`;
		msg += `- Data Points Rate: ${fmtN(Math.round(r.dp))} points/min\n`;
		msg += `- Included Devices: ${fmtN(plan.includedDevices)}\n`;
		msg += `- Total Devices: ${fmtN(inp.totalDevices)}\n`;
		msg += `- Extra Devices: ${fmtN(r.extraDev)}\n`;
		msg += `- Extra Device Cost: ${fmtC(r.extraDevCost)}\n`;
		msg += `- Included Storage: ${fmtN(plan.storage)} GB\n`;
		msg += `- Storage Used: ${fmtN(r.storageGB, 2)} GB\n`;
		msg += `- Extra Storage: ${fmtN(r.extraStorageGB, 2)} GB\n`;
		msg += `- Extra Storage Cost: ${fmtC(r.extraStorageCost)}\n`;

		const ab = r.ab;
		const hasAddons = ab.edge || ab.trendz || ab.mobile || ab.devqa;
		if (hasAddons) {
			msg += `\nAdd-ons:\n`;
			if (ab.edge) {
				msg += `- Edge Computing: ${fmtC(ab.edge.cost)}\n`;
				msg += `  - Instances: ${ab.edge.total} (${ab.edge.included} included)\n`;
				if (ab.edge.extra > 0) msg += `  - Extra Instances Cost: ${fmtC(ab.edge.extraCost)}\n`;
			}
			if (ab.trendz) {
				msg += `- Trendz Analytics: ${fmtC(ab.trendz.cost)}\n`;
				if (ab.trendz.extraDev > 0) msg += `  - Extra Devices Cost: ${fmtC(ab.trendz.extraCost)}\n`;
			}
			if (ab.mobile) {
				msg += `- White-labeled Mobile App: ${fmtC(ab.mobile.cost)} (monthly)\n`;
				msg += `  - Apps: ${ab.mobile.apps}\n`;
			}
			if (ab.devqa) {
				msg += `- Dev & QA Instances: ${fmtC(ab.devqa.cost)}\n`;
				msg += `  - Instances: ${ab.devqa.instances}\n`;
			}
		}

		msg += `\nTotal Monthly Cost: ${fmtC(finalTotal)}`;
		msg += oneTimePaymentsText(oneTimePayments(ab));

		msg += `\n\nCalculator Input:`;
		inp.profiles.forEach((p: any, i: number) => {
			msg += `\nProfile ${i + 1}:`;
			msg += `\n  - Devices: ${fmtN(p.devices)}`;
			msg += `\n  - Messages: ${fmtN(p.messages)} per ${p.messageUnit}`;
			msg += `\n  - Data Points: ${fmtN(p.dataPoints)}`;
			msg += `\n  - Retention: ${fmtN(p.retention)} months`;
		});

		state.clipboardMsg = msg;
		const contactBtn = footer.querySelector('.calc-cta') as HTMLAnchorElement | null;
		if (contactBtn) contactBtn.href = `/contact-us/?subject=${encodeURIComponent('Private Cloud')}&message=${encodeURIComponent(msg)}`;
	}

	// ─── Modal controls ───
	const { open: openModal } = makeModalController({
		modal,
		onOpen: () => {
			pushCalculatorOpen(CALC_TYPE);
			calculate({ track: false });
			requestAnimationFrame(() => initAllSliders(modal));
		},
		// The editor is open here only if a script closed the calculator under it. Flush any pending
		// interaction so the final config isn't lost in the debounce window.
		onClose: () => {
			closePayloadModal();
			calcAnalytics.flush();
		},
	});

	bindExportButtons(modal, CALC_TYPE, {
		buildText: () => state.clipboardMsg,
		filename: 'private-cloud-calculation.txt',
		getExtra: () => ({ calculator_total: lastTotal, calculator_plan: lastPlan }),
	});

	// Track footer conversion CTAs. The footer re-renders on every recalc, so
	// delegate one listener on the stable modal element (bound once in init).
	bindCtaTracking(modal, CALC_TYPE, () => ({ calculator_total: lastTotal, calculator_plan: lastPlan }));

	// ─── Render footer once ───
	footer.innerHTML = `
		<div class="calc-billing-row">
			<span class="calc-billing-label active" data-billing="monthly">Monthly</span>
			<label class="calc-toggle"><input type="checkbox" id="pc-bill-toggle" role="switch" aria-label="Toggle billing period" /><span class="calc-toggle-track"></span></label>
			<span class="calc-billing-label" data-billing="annual">Annual <span class="calc-billing-save">(Save 10%)</span></span>
		</div>
		<div class="calc-total-row"><span class="calc-total-label">Total</span><span class="calc-total-amount">$0/month</span></div>
		<a class="calc-cta" href="/contact-us/" target="_blank" rel="noopener noreferrer">Contact Us</a>`;

	const billingToggle = footer.querySelector('#pc-bill-toggle') as HTMLInputElement;
	billingToggle?.addEventListener('change', () => {
		state.billingPeriod = billingToggle.checked ? 'annual' : 'monthly';
		scheduleCalculate();
	});
	footer.querySelectorAll('.calc-billing-label').forEach(l => {
		l.addEventListener('click', () => {
			state.billingPeriod = (l as HTMLElement).dataset.billing === 'annual' ? 'annual' : 'monthly';
			if (billingToggle) billingToggle.checked = state.billingPeriod === 'annual';
			scheduleCalculate();
		});
	});

	// Reset
	$('[data-calc-reset]').addEventListener('click', () => {
		container.innerHTML = '';
		state.profiles = [];
		nextProfileId = 1;
		state.isAdvanced = false;
		$$('.calc-mode-btn').forEach(b => { b.classList.toggle('active', (b as HTMLElement).dataset.mode === 'basic'); b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.mode === 'basic')); });
		state.billingPeriod = 'monthly';
		if (billingToggle) billingToggle.checked = false;
		footer.querySelectorAll('.calc-billing-label').forEach(l => l.classList.toggle('active', (l as HTMLElement).dataset.billing === 'monthly'));
		state.addons = { edge: { on: false, count: 10 }, trendz: { on: false }, mobile: { on: false, count: 1 }, devqa: { on: false, count: 1 } };
		state.currentPlan = null;
		toggles.edge.checked = false; toggles.trendz.checked = false; toggles.mobile.checked = false; toggles.devqa.checked = false;
		cards.edge.classList.remove('active'); cards.trendz.classList.remove('active'); cards.mobile.classList.remove('active'); cards.devqa.classList.remove('active');
		edgeCounter.classList.add('hidden'); devqaCounter.classList.add('hidden'); mobileCounter.classList.add('hidden');
		mobileCountInput.value = '1'; mobileDecBtn.disabled = true;
		edgeCountInput.value = '10'; devCountInput.value = '1';
		edgeIncludedEl.textContent = '10';
		edgeDecBtn.disabled = true;
		devDecBtn.disabled = true;
		addProfile(true);
		calculate({ track: false });
	});

	// ─── Init ───
	addProfile(true);
	openImpl = openModal;
}

export function openTbPcCalc() {
	if (!openImpl) initTbPcCalc();
	openImpl?.();
}
