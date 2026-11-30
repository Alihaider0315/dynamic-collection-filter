import type { LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import {
  Page,
  Layout,
  Text,
  Card,
  Button,
  BlockStack,
  List,
  InlineStack,
  Badge,
} from "@shopify/polaris";
import { TitleBar } from "@shopify/app-bridge-react";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const settings = await prisma.filterSettings.findUnique({
    where: { shop: session.shop },
  });
  return json({ hasSettings: Boolean(settings) });
};

export default function Index() {
  const { hasSettings } = useLoaderData<typeof loader>();

  return (
    <Page>
      <TitleBar title="Dynamic Collection Filter" />
      <BlockStack gap="500">
        <Layout>
          <Layout.Section>
            <Card>
              <BlockStack gap="400">
                <BlockStack gap="200">
                  <InlineStack gap="200" blockAlign="center">
                    <Text as="h2" variant="headingMd">
                      Let shoppers filter collections instantly
                    </Text>
                    <Badge tone={hasSettings ? "success" : "attention"}>
                      {hasSettings ? "Settings saved" : "Using defaults"}
                    </Badge>
                  </InlineStack>
                  <Text variant="bodyMd" as="p">
                    Dynamic Collection Filter adds a filter block to your
                    collection pages. Shoppers narrow products down by
                    availability, price range, vendor, product type and tags —
                    instantly, with no page reload.
                  </Text>
                </BlockStack>
                <BlockStack gap="200">
                  <Text as="h3" variant="headingMd">
                    Quick start
                  </Text>
                  <List type="number">
                    <List.Item>
                      Review your default filter groups on the Filter settings
                      page.
                    </List.Item>
                    <List.Item>
                      Go to Online Store → Themes → Customize and open a
                      Collection template.
                    </List.Item>
                    <List.Item>
                      Add the "Dynamic Collection Filter" block to the
                      collection section and save.
                    </List.Item>
                  </List>
                </BlockStack>
                <InlineStack gap="300">
                  <Button url="/app/filters" variant="primary">
                    Open filter settings
                  </Button>
                </InlineStack>
              </BlockStack>
            </Card>
          </Layout.Section>
          <Layout.Section variant="oneThird">
            <Card>
              <BlockStack gap="200">
                <Text as="h2" variant="headingMd">
                  How it works
                </Text>
                <Text as="p" variant="bodyMd">
                  The storefront block reads the collection's public product
                  data (the same products.json feed every Shopify theme can
                  access) and shows or hides the product cards already on the
                  page. No app proxy, no extra database, and no changes to
                  your products.
                </Text>
                <Text as="p" variant="bodyMd">
                  Filter groups and the accent color can be adjusted per block
                  in the theme editor, so each collection can look different.
                </Text>
              </BlockStack>
            </Card>
          </Layout.Section>
        </Layout>
      </BlockStack>
    </Page>
  );
}
