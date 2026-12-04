// Lazy-loaded module for the ThingsBoard PAYG (self-managed) calculator.
// The .astro component renders the modal markup at SSR time; this module is
// dynamically imported on first call to `window.openTbPaygCalc()`, so the
// ~20 KiB of calculator JS never lands on the critical path for users who
// don't open it.

import { makeModalController } from '@root/scripts/pricing/modal-controller';
import { makeInteractionPusher, pushCalculatorOpen, bindCtaTracking, bindExportButtons, type CalculatorType } from '@root/scripts/pricing/calc-analytics';
import { createRenderScheduler } from '@root/scripts/pricing/render-scheduler';
import { oneTimeSetupHtml, oneTimeSetupText, totalLabel } from '@root/scripts/pricing/one-time-fee';
import { MOBILE_APP_SERVICE_SETUP_SUMMARY } from '@data/pricing/mobile-app-service';
import { attributionQuery } from '@util/attribution';
import { onConsentChange } from '@util/consent';
import { SM_ENTERPRISE, SM_LAST_TICK, SM_MAX, SM_PLANS, SM_RAMP_START, SM_THRESHOLDS } from '@data/pricing/tb-payg-calculator';

declare function sliderProgress(slider: HTMLInputElement): void;
declare function initAllSliders(root?: HTMLElement | Document): void;

const SM_DESCS: Record<string, { prod: string }> = {
	Pilot: { prod: 'Your plan includes 1 instance. Add a 2nd instance for HA to prevent downtime.' },
	Startup: { prod: 'Your 2 instances provide HA. Add more to scale your application.' },
	Business: { prod: 'Your plan includes 3 instances for HA. Add more to horizontally scale.' },
};

// Module-scoped reference to the open function created during init. Lets
// `openTbPaygCalc` work without re-running the (idempotent) init body.
let openImpl: (() => void) | null = null;

const CALC_TYPE: CalculatorType = 'tb_payg';

export function initTbPaygCalc() {
	if (openImpl) return;
	const modal = document.getElementById('tb-payg-calc');
	if (!(modal instanceof HTMLDialogElement)) return;
	const $ = (sel: string) => modal.querySelector(sel) as HTMLElement;

	const devicesInput = $('#sm-devices') as HTMLInputElement;
	const slider = $('#sm-slider') as HTMLInputElement;
	const prodInput = $('#sm-prod') as HTMLInputElement;
	const edgeCount = $('#sm-edge-count') as HTMLInputElement;
	const results = $('[data-calc-results]');
	const footer = $('[data-calc-footer]');
	const prodDesc = $('#sm-prod-desc');
	const edgeDesc = $('#sm-edge-desc');
	const edgeCounter = $('#sm-edge-counter');
	const mobileCount = $('#sm-mobile-count') as HTMLInputElement;
	const mobileCounter = $('#sm-mobile-counter');
	const wlPrompt = $('#sm-wl-prompt');

	const toggles = { edge: $('#sm-edge-toggle') as HTMLInputElement, trendz: $('#sm-trendz-toggle') as HTMLInputElement, mobile: $('#sm-mobile-toggle') as HTMLInputElement };
	const cards = { edge: $('#sm-edge-card'), trendz: $('#sm-trendz-card'), mobile: $('#sm-mobile-card') };

	let state = { devices: SM_THRESHOLDS[0], prodInstances: 1, addons: { edge: { on: false, count: 1 }, trendz: { on: false }, mobile: { on: false, count: 1 } } };

	// Last settled total + plan, updated wherever sendSmGTM runs, read by the
	// footer CTA click handler so it reports the value live at click time.
	let lastTotal: number | null = null;
	let lastPlan = '';

	const calcAnalytics = makeInteractionPusher(CALC_TYPE);
	function sendSmGTM(total: number | null) {
		const isEnterprise = state.devices >= SM_ENTERPRISE;
		calcAnalytics.push({
			event: 'calculator_interaction',
			calculator_devices: state.devices,
			calculator_plan: isEnterprise ? 'Enterprise' : getPlan(state.devices).name,
			calculator_instances: state.prodInstances,
			calculator_addon_trendz_bot_area: state.addons.trendz.on,
			calculator_addon_bot_area: state.addons.edge.on,
			calculator_total: isEnterprise ? null : total,
		});
	}

	const fmt = (n: number) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/,/g, ' ');
	const fmtN = (n: number) => n.toLocaleString('en-US').replace(/,/g, ' ');

	function getPlan(d: number) {
		return SM_PLANS.plans.find((p) => d <= (p.includedDevices ?? Infinity)) ?? SM_PLANS.plans[SM_PLANS.plans.length - 1];
	}

	function sliderToDevices(v: number): number {
		if (v <= SM_LAST_TICK) return SM_THRESHOLDS[Math.min(Math.round(v), SM_LAST_TICK)];
		return Math.round(SM_RAMP_START + (v - SM_LAST_TICK) * (SM_MAX - SM_RAMP_START));
	}

	function devicesToSlider(d: number): number {
		if (d <= SM_RAMP_START) { const idx = SM_THRESHOLDS.findIndex(t => d <= t); return idx !== -1 ? idx : SM_LAST_TICK; }
		return SM_LAST_TICK + (d - SM_RAMP_START) / (SM_MAX - SM_RAMP_START);
	}

	function updateProgress() {
		sliderProgress(slider);
	}

	function setStepper(container: HTMLElement, input: HTMLInputElement, value: number, min: number) {
		(container.querySelector('[data-action="decrement"]') as HTMLButtonElement).disabled = value <= min;
		(container.querySelector('[data-action="increment"]') as HTMLButtonElement).disabled = false;
		input.disabled = false;
		input.value = String(value);
	}

	const infoSvg = '<svg viewBox="0 0 24 24" width="14" height="14" data-icon><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0-18 0m9-3h.01"/><path d="M11 12h1v4h1"/></g></svg>';

	function tip(text: string) {
		return ` <span class="calc-tooltip">${infoSvg}<span class="calc-tooltip-text"><span class="calc-tooltip-arrow"></span><span class="calc-tooltip-body">${text}</span></span></span>`;
	}

	function row(label: string, value: string, tooltip?: string) {
		const t = tooltip ? tip(tooltip) : '';
		return `<div class="calc-result-row"><span class="calc-row-label">${label}:</span><span class="calc-row-value">${value}${t}</span></div>`;
	}

	function updateUI(plan: any) {
		const d = SM_DESCS[plan.name] || SM_DESCS.Business;
		prodDesc.textContent = d.prod;

		state.prodInstances = Math.max(state.prodInstances, plan.includedProdInstances);

		setStepper($('#sm-prod-stepper'), prodInput, state.prodInstances, plan.includedProdInstances);
		wlPrompt.classList.toggle('hidden', plan.wl === true);
		updateAddons(plan);
	}

	function updateAddons(plan: any) {
		cards.edge.classList.remove('addon-free'); toggles.edge.disabled = false; toggles.edge.checked = state.addons.edge.on;
		cards.edge.classList.toggle('active', state.addons.edge.on);
		if (state.addons.edge.on) {
			state.addons.edge.count = Math.max(state.addons.edge.count, plan.edgeInstancesIncluded);
			edgeCount.value = String(state.addons.edge.count); edgeCounter.classList.remove('hidden');
			edgeDesc.textContent = `${plan.edgeInstancesIncluded} Edge instance${plan.edgeInstancesIncluded > 1 ? 's are' : ' is'} included.`;
			($('#sm-edge-stepper').querySelector('[data-action="decrement"]') as HTMLButtonElement).disabled = state.addons.edge.count <= plan.edgeInstancesIncluded;
		} else { edgeCounter.classList.add('hidden'); edgeDesc.textContent = 'Process data where it is collected.'; }
		cards.trendz.classList.remove('addon-free'); toggles.trendz.disabled = false; toggles.trendz.checked = state.addons.trendz.on;
		cards.trendz.classList.toggle('active', state.addons.trendz.on);
		cards.mobile.classList.remove('addon-disabled'); toggles.mobile.disabled = false; toggles.mobile.checked = state.addons.mobile.on;
		cards.mobile.classList.toggle('active', state.addons.mobile.on);
		mobileCounter.classList.toggle('hidden', !state.addons.mobile.on);
		if (state.addons.mobile.on) {
			mobileCount.value = String(state.addons.mobile.count);
			($('#sm-mobile-stepper').querySelector('[data-action="decrement"]') as HTMLButtonElement).disabled = state.addons.mobile.count <= 1;
		}
	}

	function calculate(opts?: { track?: boolean }) {
		cancelQueuedCalculate();
		if (state.devices >= SM_ENTERPRISE) { lastTotal = null; lastPlan = 'Enterprise'; renderEnterprise(); if (opts?.track !== false) sendSmGTM(null); return; }
		const plan = getPlan(state.devices);
		updateUI(plan);

		const isBusiness = plan.name === 'Business';
		let total = plan.price;

		let extraDev = 0, extraDevCost = 0;
		if (isBusiness && state.devices > plan.includedDevices) {
			extraDev = state.devices - plan.includedDevices;
			extraDevCost = extraDev * (plan.extraDevicePrice || 0);
			total += extraDevCost;
		}

		const extraProd = Math.max(0, state.prodInstances - plan.includedProdInstances);
		const extraProdCost = extraProd * plan.extraProdInstancePrice;
		total += extraProdCost;

		let edgeCost = 0;
		if (state.addons.edge.on) {
			const extraEdges = Math.max(0, state.addons.edge.count - plan.edgeInstancesIncluded);
			edgeCost = plan.edgeMonthPrice + extraEdges * (plan.extraEdgePrice || 0);
			total += edgeCost;
		}

		let trendzCost = 0;
		if (state.addons.trendz.on) {
			const trendzExtra = (isBusiness && extraDev > 0 && plan.trendzExtraDevicePrice) ? extraDev * plan.trendzExtraDevicePrice : 0;
			trendzCost = plan.trendzMonthPrice + trendzExtra;
			total += trendzCost;
		}

		let mobileCost = 0;
		if (state.addons.mobile.on) { mobileCost = state.addons.mobile.count * SM_PLANS.mobileApp; total += mobileCost; }

		// Results

		let html = `<div class="calc-optimal-plan"><span class="calc-optimal-label">Subscription plan:</span><span class="calc-optimal-value">${plan.name}</span></div>`;

		// Plan section (collapsible)
		html += `<div class="calc-section"><div class="calc-section-header"><span class="calc-section-title">${plan.name}</span><span class="calc-section-price">${fmt(plan.price)}${tip('Base plan price')}</span></div><div class="calc-section-body">`;
		html += row('Included Devices', fmtN(plan.includedDevices), `Devices included in the ${plan.name} plan.`);
		html += row('Included Prod Instances', fmtN(plan.includedProdInstances), `Production instances included in the ${plan.name} plan.`);
		html += row('White Labeling', plan.wl ? '<span class="calc-result-badge">Enabled</span>' : '<span class="calc-result-badge calc-result-badge--disabled">Disabled</span>');
		html += row('Base Price', `${fmt(plan.price)}`, 'Monthly subscription fee for the selected plan.');
		if (extraDev > 0) html += row('Extra Devices', fmtN(extraDev), 'Devices beyond what’s included in your plan.');
		if (extraDevCost > 0) html += row('Extra Device Cost', fmt(extraDevCost), `${fmtN(extraDev)} extra devices × $${plan.extraDevicePrice}/device`);
		if (extraProd > 0) html += row('Extra Prod Instances', fmtN(extraProd), 'Additional production instances beyond what’s included.');
		if (extraProdCost > 0) html += row('Extra Prod Instances Cost', fmt(extraProdCost), `${fmtN(extraProd)} × ${fmt(plan.extraProdInstancePrice)}/instance`);
		html += `</div></div>`;

		// Add-ons
		html += `<div class="calc-addons-divider">Add-ons</div>`;

		// Edge
		if (state.addons.edge.on && edgeCost > 0) {
			html += `<div class="calc-addon-active"><div class="calc-addon-result"><span class="calc-addon-result-name">Edge Computing</span><span class="calc-section-price">${fmt(edgeCost)}${tip('Edge Computing add-on total')}</span></div>`;
			html += row('Add-on Base Price', fmt(plan.edgeMonthPrice), 'Monthly base price for Edge Computing');
			html += row('Included Edges', fmtN(plan.edgeInstancesIncluded), 'Edge instances included with this plan');
			const extraEdges = Math.max(0, state.addons.edge.count - plan.edgeInstancesIncluded);
			html += row('Extra Edges', fmtN(extraEdges), 'Additional edge instances beyond included');
			if (extraEdges > 0) html += row('Extra Edges Cost', fmt(extraEdges * (plan.extraEdgePrice || 0)), `${fmtN(extraEdges)} × ${fmt(plan.extraEdgePrice || 0)}`);
			html += `</div>`;
		} else {
			html += `<div class="calc-addon-result"><span class="calc-addon-result-name">Edge Computing</span><button type="button" class="calc-addon-result-action" data-enable-addon="edge">Add (${fmt(plan.edgeMonthPrice)})</button></div>`;
		}

		// Trendz
		if (state.addons.trendz.on && trendzCost > 0) {
			html += `<div class="calc-addon-result"><span class="calc-addon-result-name">Trendz Analytics</span><span class="calc-section-price">${fmt(trendzCost)}${tip('Trendz Analytics add-on total')}</span></div>`;
		} else {
			html += `<div class="calc-addon-result"><span class="calc-addon-result-name">Trendz Analytics</span><button type="button" class="calc-addon-result-action" data-enable-addon="trendz">Add (${fmt(plan.trendzMonthPrice)})</button></div>`;
		}

		// Mobile
		if (state.addons.mobile.on && mobileCost > 0) {
			const apps = state.addons.mobile.count;
			html += `<div class="calc-addon-active"><div class="calc-addon-result"><span class="calc-addon-result-name">White-labeled Mobile App</span><span class="calc-section-price">${fmt(mobileCost)}${tip('White-labeled Mobile App total')}</span></div>`;
			html += row('Mobile Apps', fmtN(apps), 'One branded app per brand or client');
			html += row('Monthly Cost', fmt(mobileCost), `${fmtN(apps)} × ${fmt(SM_PLANS.mobileApp)}`);
			html += row('One-time Setup', fmt(apps * SM_PLANS.mobileAppSetup), `${fmtN(apps)} × ${fmt(SM_PLANS.mobileAppSetup)}, paid once and not included in the monthly total`);
			html += `</div>`;
		} else {
			html += `<div class="calc-addon-result"><span class="calc-addon-result-name">White-labeled Mobile App</span><button type="button" class="calc-addon-result-action" data-enable-addon="mobile">Add (${fmt(SM_PLANS.mobileApp)})</button></div>`;
		}

		// The panel keeps its scroll position across the swap on its own. Saving
		// and restoring scrollTop around it forced two full layouts per render.
		results.innerHTML = html;

		// Footer — build total tooltip
		const totalParts = [`${fmt(plan.price)} (base plan)`];
		if (extraDevCost > 0) totalParts.push(`${fmt(extraDevCost)} (extra devices)`);
		if (extraProdCost > 0) totalParts.push(`${fmt(extraProdCost)} (extra prod instances)`);
		if (edgeCost > 0) totalParts.push(`${fmt(edgeCost)} (Edge)`);
		if (trendzCost > 0) totalParts.push(`${fmt(trendzCost)} (Trendz)`);
		if (mobileCost > 0) totalParts.push(`${fmt(mobileCost)} (Mobile App)`);

		// Build license portal URL with items
		const items: Record<string, any> = {};
		if (extraDev > 0) items.extraDeviceCount = extraDev;
		if (extraProd > 0) items.extraInstanceCount = extraProd;
		if (state.addons.edge.on) {
			items.edgeEnabled = true;
			const extraEdges = Math.max(0, state.addons.edge.count - plan.edgeInstancesIncluded);
			if (extraEdges > 0) items.extraEdgeCount = extraEdges;
		}
		if (state.addons.trendz.on) items.trendzEnabled = true;
		// The license portal sells the white-labeled mobile app per app (MOBILE_APP add-on).
		if (state.addons.mobile.on) items.mobileAppCount = state.addons.mobile.count;
		let ctaUrl = `https://license.thingsboard.io/signup?createSubscription=true&productId=${plan.productId}&planId=${plan.planId}`;
		const itemsStr = JSON.stringify(items);
		if (itemsStr !== '{}') ctaUrl += '&items=' + encodeURIComponent(itemsStr);
		const attribution = attributionQuery();
		if (attribution) ctaUrl += '&' + attribution;

		const apps = state.addons.mobile.count;
		const setup = mobileCost > 0 ? oneTimeSetupHtml(apps, fmt(apps * SM_PLANS.mobileAppSetup), fmt(SM_PLANS.mobileAppSetup), fmtN(apps), tip(MOBILE_APP_SERVICE_SETUP_SUMMARY)) : '';
		footer.innerHTML = `<div class="calc-total-row"><span class="calc-total-label">${totalLabel(!!setup)}</span><span class="calc-total-amount">${fmt(total)}/month${tip(totalParts.join(' + '))}</span></div>${setup}<a class="calc-cta" target="_blank" rel="noopener noreferrer">Get started</a>`;
		// Set as an attribute, never parsed as markup: the URL carries campaign tags from the visitor's own link.
		footer.querySelector('.calc-cta')!.setAttribute('href', ctaUrl);

		lastTotal = total; lastPlan = plan.name;
		if (opts?.track !== false) sendSmGTM(total);
	}

	// Delegated handler for [data-enable-addon] buttons rendered inside the
	// results panel. Bound once here instead of per-button on every calculate(),
	// which both leaked listeners and wasted CPU on each slider tick.
	results.addEventListener('click', (e) => {
		const btn = (e.target as HTMLElement)?.closest('[data-enable-addon]') as HTMLElement | null;
		if (!btn) return;
		const key = btn.dataset.enableAddon as string;
		if (!(key in toggles)) return;
		(toggles as any)[key].checked = true;
		(state.addons as any)[key].on = true;
		if (key === 'edge') { state.addons.edge.count = 1; edgeCounter.classList.remove('hidden'); }
		cards[key as keyof typeof cards].classList.add('active');
		scheduleCalculate();
	});

	// Footer CTA tracking. Footer re-renders every recalc, so delegate one click
	// listener on the stable modal element. lastTotal/lastPlan are the settled
	// values at click time.
	bindCtaTracking(modal, CALC_TYPE, () => ({ calculator_total: lastTotal, calculator_plan: lastPlan }));

	function renderEnterprise() {
		let html = `<div class="calc-optimal-plan"><span class="calc-optimal-label">Deployment Summary</span></div>`;
		html += `<p style="font-size:14px;color:var(--color-text-secondary);margin-bottom:16px;">You are building at an impressive scale.</p>`;
		html += row('Devices', fmtN(state.devices));
		html += row('Production Instances', fmtN(state.prodInstances));
		if (state.addons.edge.on) html += row('Edge Instances', fmtN(state.addons.edge.count));
		if (state.addons.trendz.on) html += row('Trendz Analytics', 'Enabled');
		if (state.addons.mobile.on) html += row('Mobile Apps', fmtN(state.addons.mobile.count));
		html += `<p class="calc-enterprise-msg">You have reached a tier where economies of scale apply. Let’s talk about aligning our pricing with your specific rollout schedule and volume requirements.</p>`;
		results.innerHTML = html;

		const msg = `Enterprise Request\n- Devices: ${fmtN(state.devices)}\n- Prod Instances: ${fmtN(state.prodInstances)}` +
			(state.addons.edge.on ? `\n- Edge Instances: ${fmtN(state.addons.edge.count)}` : '') +
			(state.addons.trendz.on ? `\n- Trendz Analytics: Enabled` : '') +
			(state.addons.mobile.on ? `\n- Mobile Apps: ${fmtN(state.addons.mobile.count)}` : '');
		footer.innerHTML = `<a class="calc-cta" href="/contact-us/?subject=${encodeURIComponent('ThingsBoard Products')}&message=${encodeURIComponent(msg)}" target="_blank" rel="noopener noreferrer">Get Enterprise Quote</a>`;
	}

	// Results renders are batched to one per frame; the rules live in render-scheduler.ts.
	const {
		schedule: scheduleCalculate,
		commit: commitCalculate,
		cancel: cancelQueuedCalculate,
	} = createRenderScheduler(() => calculate());

	// ─── Slider ───
	slider.addEventListener('input', () => { state.devices = sliderToDevices(parseFloat(slider.value)); devicesInput.value = String(state.devices); updateProgress(); scheduleCalculate(); });
	// Snap a release onto the plan ticks; past the last tick the range is continuous.
	slider.addEventListener('change', () => { const v = parseFloat(slider.value); if (v <= SM_LAST_TICK) { const s = Math.round(v); slider.value = String(s); state.devices = sliderToDevices(s); devicesInput.value = String(state.devices); updateProgress(); scheduleCalculate(); } });
	// A key press moves the range by one 0.01 step, which the release snap rounds straight back onto
	// the tick it started from, so on the ticks a key moves a whole tick. Past the last tick the
	// default step applies, and the last tick steps right into that range. Modified keys pass
	// through: Alt/Cmd+Arrow is the browser's Back and Forward.
	const TICK_KEYS: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, PageUp: 1, ArrowLeft: -1, ArrowDown: -1, PageDown: -1 };
	slider.addEventListener('keydown', (e) => {
		if (e.altKey || e.ctrlKey || e.metaKey) return;
		const dir = TICK_KEYS[e.key]; const v = parseFloat(slider.value);
		if (!dir || v > SM_LAST_TICK || (dir > 0 && v >= SM_LAST_TICK)) return;
		e.preventDefault();
		const s = Math.max(0, Math.round(v) + dir);
		slider.value = String(s); state.devices = sliderToDevices(s); devicesInput.value = String(state.devices); updateProgress(); scheduleCalculate();
	});
	devicesInput.addEventListener('input', () => { const d = parseInt(devicesInput.value); if (!isNaN(d) && d > 0) { state.devices = Math.min(SM_MAX, d); slider.value = String(devicesToSlider(state.devices)); updateProgress(); scheduleCalculate(); } });
	devicesInput.addEventListener('blur', () => { let d = Math.max(1, Math.min(SM_MAX, parseInt(devicesInput.value) || 1)); if (d <= SM_RAMP_START) d = SM_THRESHOLDS.find(t => d <= t) || SM_RAMP_START; const changed = d !== state.devices; state.devices = d; devicesInput.value = String(d); slider.value = String(devicesToSlider(d)); updateProgress(); commitCalculate(changed); });

	// ─── Steppers ───
	function bindStepper(containerId: string, key: 'prod' | 'edge' | 'mobile') {
		const sInp = $(containerId).querySelector('input[type="number"]') as HTMLInputElement;
		$(containerId).querySelectorAll('.calc-stepper-btn').forEach(btn => {
			btn.addEventListener('click', () => {
				if ((btn as HTMLButtonElement).disabled) return;
				const action = (btn as HTMLElement).dataset.action;
				const plan = getPlan(state.devices);
				if (key === 'prod') { state.prodInstances = action === 'increment' ? state.prodInstances + 1 : Math.max(plan.includedProdInstances, state.prodInstances - 1); }
				else if (key === 'edge') { const min = plan.edgeInstancesIncluded; state.addons.edge.count = action === 'increment' ? state.addons.edge.count + 1 : Math.max(min, state.addons.edge.count - 1); }
				else if (key === 'mobile') { state.addons.mobile.count = action === 'increment' ? state.addons.mobile.count + 1 : Math.max(1, state.addons.mobile.count - 1); }
				scheduleCalculate();
			});
		});
		sInp?.addEventListener('input', () => {
			const v = parseInt(sInp.value);
			if (isNaN(v) || v < 0) return;
			if (key === 'prod') state.prodInstances = v;
			else if (key === 'edge') state.addons.edge.count = v;
			else if (key === 'mobile' && v >= 1) state.addons.mobile.count = v;
			scheduleCalculate();
		});
		sInp?.addEventListener('blur', () => {
			const plan = getPlan(state.devices);
			const prev = key === 'prod' ? state.prodInstances : key === 'edge' ? state.addons.edge.count : state.addons.mobile.count;
			let v = parseInt(sInp.value) || 0;
			if (key === 'prod') { v = Math.max(plan.includedProdInstances, v); state.prodInstances = v; }
			else if (key === 'edge') { v = Math.max(plan.edgeInstancesIncluded, v); state.addons.edge.count = v; }
			else { v = Math.max(1, v); state.addons.mobile.count = v; }
			sInp.value = String(v);
			commitCalculate(v !== prev);
		});
	}
	bindStepper('#sm-prod-stepper', 'prod');
	bindStepper('#sm-edge-stepper', 'edge');
	bindStepper('#sm-mobile-stepper', 'mobile');

	// ─── Addon toggles ───
	(['edge', 'trendz', 'mobile'] as const).forEach(key => {
		toggles[key].addEventListener('change', () => {
			if (toggles[key].disabled) return;
			(state.addons as any)[key].on = toggles[key].checked;
			if (key === 'edge' && !toggles[key].checked) state.addons.edge.count = 1;
			if (key === 'mobile' && !toggles[key].checked) state.addons.mobile.count = 1;
			scheduleCalculate();
		});
	});

	// Choose pilot
	$('#sm-choose-pilot').addEventListener('click', () => {
		state.devices = SM_THRESHOLDS[0]; devicesInput.value = String(state.devices); slider.value = '0'; updateProgress(); scheduleCalculate();
	});

	// ─── Modal ───
	const { open: openModal } = makeModalController({
		modal,
		onOpen: () => {
			pushCalculatorOpen(CALC_TYPE);
			updateProgress();
			requestAnimationFrame(() => initAllSliders(modal));
			calculate({ track: false });
		},
		onClose: () => calcAnalytics.flush(),
	});

	// Build clipboard text from current state
	function buildSummaryText(): string {
		if (state.devices >= SM_ENTERPRISE) {
			let msg = `Enterprise Request\n- Devices: ${fmtN(state.devices)}\n- Prod Instances: ${fmtN(state.prodInstances)}`;
			if (state.addons.edge.on) msg += `\n- Edge Instances: ${fmtN(state.addons.edge.count)}`;
			if (state.addons.trendz.on) msg += `\n- Trendz Analytics: Enabled`;
			if (state.addons.mobile.on) msg += `\n- Mobile Apps: ${fmtN(state.addons.mobile.count)}`;
			return msg;
		}
		const plan = getPlan(state.devices);
		const isBusiness = plan.name === 'Business';
		let extraDev = 0, extraDevCost = 0;
		if (isBusiness && state.devices > plan.includedDevices) {
			extraDev = state.devices - plan.includedDevices;
			extraDevCost = extraDev * (plan.extraDevicePrice || 0);
		}
		const extraProd = Math.max(0, state.prodInstances - plan.includedProdInstances);
		const extraProdCost = extraProd * plan.extraProdInstancePrice;
		let edgeCost = 0;
		if (state.addons.edge.on) {
			const extraEdges = Math.max(0, state.addons.edge.count - plan.edgeInstancesIncluded);
			edgeCost = plan.edgeMonthPrice + extraEdges * (plan.extraEdgePrice || 0);
		}
		let trendzCost = 0;
		if (state.addons.trendz.on) {
			const trendzExtra = (isBusiness && extraDev > 0 && plan.trendzExtraDevicePrice) ? extraDev * plan.trendzExtraDevicePrice : 0;
			trendzCost = plan.trendzMonthPrice + trendzExtra;
		}
		const mobileCost = state.addons.mobile.on ? state.addons.mobile.count * SM_PLANS.mobileApp : 0;
		const total = plan.price + extraDevCost + extraProdCost + edgeCost + trendzCost + mobileCost;

		let msg = `Subscription Plan: ${plan.name} (${fmt(plan.price)})\n`;
		msg += `- Devices: ${fmtN(state.devices)}\n`;
		msg += `- Included Devices: ${fmtN(plan.includedDevices)}\n`;
		msg += `- Included Prod Instances: ${fmtN(plan.includedProdInstances)}\n`;
		if (plan.wl) msg += `- White Labeling: Enabled\n`;
		if (extraDev > 0) msg += `- Extra Devices: ${fmtN(extraDev)} (${fmt(extraDevCost)})\n`;
		if (extraProd > 0) msg += `- Extra Prod Instances: ${fmtN(extraProd)} (${fmt(extraProdCost)})\n`;

		const hasAddons = edgeCost > 0 || trendzCost > 0 || mobileCost > 0;
		if (hasAddons) {
			msg += `\nAdd-ons:\n`;
			if (edgeCost > 0) msg += `- Edge Computing: ${fmt(edgeCost)} (${fmtN(state.addons.edge.count)} instances)\n`;
			if (trendzCost > 0) msg += `- Trendz Analytics: ${fmt(trendzCost)}\n`;
			if (mobileCost > 0) msg += `- White-labeled Mobile App: ${fmt(mobileCost)} (${fmtN(state.addons.mobile.count)} apps, one-time setup: ${fmt(state.addons.mobile.count * SM_PLANS.mobileAppSetup)})\n`;
		}
		msg += `\nTotal Monthly Cost: ${fmt(total)}`;
		if (mobileCost > 0) {
			const apps = state.addons.mobile.count;
			msg += oneTimeSetupText(apps, fmt(apps * SM_PLANS.mobileAppSetup), fmt(SM_PLANS.mobileAppSetup), fmtN(apps));
		}
		return msg;
	}

	// Copy + download export buttons.
	bindExportButtons(modal, CALC_TYPE, {
		buildText: buildSummaryText,
		filename: 'self-managed-calculation.txt',
		getExtra: () => ({ calculator_total: lastTotal, calculator_plan: lastPlan }),
	});

	// Reset
	$('[data-calc-reset]').addEventListener('click', () => {
		state = { devices: SM_THRESHOLDS[0], prodInstances: 1, addons: { edge: { on: false, count: 1 }, trendz: { on: false }, mobile: { on: false, count: 1 } } };
		devicesInput.value = String(state.devices); slider.value = '0';
		toggles.edge.checked = false; toggles.trendz.checked = false; toggles.mobile.checked = false;
		cards.edge.classList.remove('active', 'addon-free'); cards.trendz.classList.remove('active', 'addon-free'); cards.mobile.classList.remove('active', 'addon-disabled');
		edgeCounter.classList.add('hidden');
		edgeCount.value = '1';
		mobileCounter.classList.add('hidden');
		mobileCount.value = '1';
		($('#sm-edge-stepper').querySelector('[data-action="decrement"]') as HTMLButtonElement).disabled = true;
		updateProgress(); calculate({ track: false });
	});

	updateProgress(); calculate({ track: false });
	// The CTA carries attribution, which a consent change adds or removes.
	onConsentChange(() => calculate({ track: false }));
	requestAnimationFrame(() => initAllSliders(modal));
	openImpl = openModal;
}

export function openTbPaygCalc() {
	if (!openImpl) initTbPaygCalc();
	openImpl?.();
}
