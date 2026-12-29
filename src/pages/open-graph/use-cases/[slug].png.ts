import { createOgEndpoint } from '@root/pages/open-graph/_shared/endpoint';
import { getUseCaseCardInputs } from '@root/pages/open-graph/_shared/page-data';

export const { getStaticPaths, GET } = createOgEndpoint(await getUseCaseCardInputs());
