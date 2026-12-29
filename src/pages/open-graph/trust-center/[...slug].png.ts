import { createOgEndpoint } from '@root/pages/open-graph/_shared/endpoint';
import { getTrustCenterCardInputs } from '@root/pages/open-graph/_shared/page-data';

export const { getStaticPaths, GET } = createOgEndpoint(await getTrustCenterCardInputs());
