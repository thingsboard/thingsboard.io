import type { AddOnItem } from './types';
import {
	MOBILE_APP_SERVICE,
	MOBILE_APP_SERVICE_CARD_DESCRIPTION,
	MOBILE_APP_SERVICE_NAME,
	MOBILE_APP_SERVICE_CARD_TOOLTIP,
	eur,
	mobileAppServiceFaqId,
} from './mobile-app-service';

import edgeIcon from '../../assets/pricing/edge-add-on-icon.svg?raw';
import trendzIcon from '../../assets/pricing/trendz-add-on-icon.svg?raw';
import mobileIcon from '../../assets/pricing/wl-add-on-icon.svg?raw';

const EDGE_TOOLTIP =
	'Run a local on-prem instance to keep operations running even when the internet is down.';
const TRENDZ_TOOLTIP =
	'Turn raw IoT data into actionable insights with advanced analytics and trend prediction.';

export const cloudAddOns: { na: AddOnItem[]; eu: AddOnItem[] } = {
	na: [
		{
			id: 'cloud-edge',
			name: 'Edge Computing',
			description: 'Process data where it is collected',
			icon: edgeIcon,
			priceUsd: 9,
			period: '/month',
			startingFrom: true,
			faqId: 'edge-addon-cloud-what-is',
			faqTooltip: EDGE_TOOLTIP,
		},
		{
			id: 'cloud-trendz',
			name: 'Trendz Analytics',
			description: 'Advanced analytics for your solution',
			icon: trendzIcon,
			priceUsd: 29,
			period: '/month',
			startingFrom: true,
			faqId: 'trendz-what-is',
			faqTooltip: TRENDZ_TOOLTIP,
		},
		{
			id: 'cloud-mobile',
			name: MOBILE_APP_SERVICE_NAME,
			description: MOBILE_APP_SERVICE_CARD_DESCRIPTION,
			icon: mobileIcon,
			priceUsd: MOBILE_APP_SERVICE.monthlyUsd,
			period: '/month',
			setupFee: MOBILE_APP_SERVICE.setupFeeUsd,
			unit: 'app',
			faqId: mobileAppServiceFaqId('cloud', 'included'),
			faqTooltip: MOBILE_APP_SERVICE_CARD_TOOLTIP,
		},
	],
	eu: [
		{
			id: 'cloud-edge-eu',
			name: 'Edge Computing',
			description: 'Process data where it is collected',
			icon: edgeIcon,
			priceUsd: '\u20AC9',
			period: '/month',
			startingFrom: true,
			faqId: 'edge-addon-cloud-what-is',
			faqTooltip: EDGE_TOOLTIP,
		},
		{
			id: 'cloud-trendz-eu',
			name: 'Trendz Analytics',
			description: 'Advanced analytics for your solution',
			icon: trendzIcon,
			priceUsd: '\u20AC28',
			period: '/month',
			startingFrom: true,
			faqId: 'trendz-what-is',
			faqTooltip: TRENDZ_TOOLTIP,
		},
		{
			id: 'cloud-mobile-eu',
			name: MOBILE_APP_SERVICE_NAME,
			description: MOBILE_APP_SERVICE_CARD_DESCRIPTION,
			icon: mobileIcon,
			priceUsd: eur(MOBILE_APP_SERVICE.monthlyEur),
			period: '/month',
			setupFee: MOBILE_APP_SERVICE.setupFeeEur,
			setupFeeCurrency: '€',
			unit: 'app',
			faqId: mobileAppServiceFaqId('cloud', 'included'),
			faqTooltip: MOBILE_APP_SERVICE_CARD_TOOLTIP,
		},
	],
};
