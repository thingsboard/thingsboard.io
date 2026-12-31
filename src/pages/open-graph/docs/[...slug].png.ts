import { createOgEndpoint } from '@root/pages/open-graph/_shared/endpoint';
import { getDocsCardInputs } from '@root/pages/open-graph/_shared/page-data';

export const { getStaticPaths, GET } = createOgEndpoint(await getDocsCardInputs());
