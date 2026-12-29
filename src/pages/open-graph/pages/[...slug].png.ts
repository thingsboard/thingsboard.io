import { createOgEndpoint } from '@root/pages/open-graph/_shared/endpoint';
import { getCollectionIndexInputs, getMarketingCardInputs } from '@root/pages/open-graph/_shared/page-data';

const inputs = [...(await getMarketingCardInputs()), ...(await getCollectionIndexInputs())];
export const { getStaticPaths, GET } = createOgEndpoint(inputs);
