import { createOgEndpoint } from '@root/pages/open-graph/_shared/endpoint';
import { getCaseStudyCardInputs } from '@root/pages/open-graph/_shared/page-data';

export const { getStaticPaths, GET } = createOgEndpoint(await getCaseStudyCardInputs());
