import { createOgEndpoint } from '@root/pages/open-graph/_shared/endpoint';
import { getPartnerCardInputs } from '@root/pages/open-graph/_shared/page-data';

export const { getStaticPaths, GET } = createOgEndpoint(await getPartnerCardInputs());
