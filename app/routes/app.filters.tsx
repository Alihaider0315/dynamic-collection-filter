import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { Form, useActionData, useLoaderData } from "@remix-run/react";
import {
  Page, Layout, Card, BlockStack, Text, TextField, Button, Banner, Checkbox, List,
} from "@shopify/polaris";
import { TitleBar } from "@shopify/app-bridge-react";
import { useState } from "react";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";

const DEFAULTS = {
  enableAvailability: true,
  enablePrice: true,
  enableVendor: true,
  enableType: true,
  enableTags: true,
  showResultCount: true,
  accentColor: "#008060",
  maxTags: 20,
};

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const saved = await prisma.filterSettings.findUnique({
    where: { shop: session.shop },
  });
  return json({ settings: saved ?? { shop: session.shop, ...DEFAULTS } });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const form = await request.formData();
  const on = (name: string) => form.get(name) === "on";

  const accentColor = String(form.get("accentColor") || "").trim();
  if (!/^#[0-9a-fA-F]{6}$/.test(accentColor)) {
    return json(
      { ok: false, message: "Accent color must be a hex color like #008060." },
      { status: 400 },
    );
  }
  const maxTags = parseInt(String(form.get("maxTags") || "20"), 10);
  if (Number.isNaN(maxTags) || maxTags < 0 || maxTags > 500) {
    return json(
      { ok: false, message: "Max tags must be between 0 and 500 (0 = no cap)." },
      { status: 400 },
    );
  }

  const data = {
    enableAvailability: on("enableAvailability"),
    enablePrice: on("enablePrice"),
    enableVendor: on("enableVendor"),
    enableType: on("enableType"),
    enableTags: on("enableTags"),
    showResultCount: on("showResultCount"),
    accentColor,
    maxTags,
  };
  await prisma.filterSettings.upsert({
    where: { shop: session.shop },
    create: { shop: session.shop, ...data },
    update: data,
  });
  return json({ ok: true, message: "Filter settings saved." });
};

export default function FiltersPage() {
  const { settings } = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const [accentColor, setAccentColor] = useState(settings.accentColor);
  const [maxTags, setMaxTags] = useState(String(settings.maxTags));
  const [groups, setGroups] = useState({
    enableAvailability: settings.enableAvailability,
    enablePrice: settings.enablePrice,
    enableVendor: settings.enableVendor,
    enableType: settings.enableType,
    enableTags: settings.enableTags,
    showResultCount: settings.showResultCount,
  });
  const toggle =
    (key: keyof typeof groups) =>
    (checked: boolean) =>
      setGroups((g) => ({ ...g, [key]: checked }));

  return (
    <Page>
      <TitleBar title="Filter settings" />
      <Layout>
        <Layout.Section>
          <BlockStack gap="400">
            {result && (
              <Banner tone={result.ok ? "success" : "critical"}>{result.message}</Banner>
            )}
            <Card>
              <BlockStack gap="300">
                <Text as="h2" variant="headingMd">Default filter groups</Text>
                <Text as="p" tone="subdued">
                  These are your saved defaults. In the theme editor you can still
                  turn each group on or off per collection block — the block
                  settings always win on the storefront.
                </Text>
                <Form method="post">
                  <BlockStack gap="300">
                    <Checkbox label="Availability (in stock only)" name="enableAvailability" value="on" checked={groups.enableAvailability} onChange={toggle("enableAvailability")} />
                    <Checkbox label="Price range" name="enablePrice" value="on" checked={groups.enablePrice} onChange={toggle("enablePrice")} />
                    <Checkbox label="Vendor / brand" name="enableVendor" value="on" checked={groups.enableVendor} onChange={toggle("enableVendor")} />
                    <Checkbox label="Product type" name="enableType" value="on" checked={groups.enableType} onChange={toggle("enableType")} />
                    <Checkbox label="Tags" name="enableTags" value="on" checked={groups.enableTags} onChange={toggle("enableTags")} />
                    <Checkbox label="Show result count" name="showResultCount" value="on" checked={groups.showResultCount} onChange={toggle("showResultCount")} />
                    <TextField label="Accent color (hex)" value={accentColor} onChange={setAccentColor} name="accentColor" placeholder="#008060" autoComplete="off" />
                    <TextField label="Max tags shown (0 = no cap)" type="number" value={maxTags} onChange={setMaxTags} name="maxTags" />
                    <Button submit variant="primary">Save settings</Button>
                  </BlockStack>
                </Form>
              </BlockStack>
            </Card>
            <Card>
              <BlockStack gap="300">
                <Text as="h2" variant="headingMd">How to add the filter to your store</Text>
                <List type="number">
                  <List.Item>Go to <b>Online Store → Themes → Customize</b>.</List.Item>
                  <List.Item>Open a <b>Collection</b> template.</List.Item>
                  <List.Item>In the collection section, click <b>Add block</b> and choose <b>Dynamic Collection Filter</b>.</List.Item>
                  <List.Item>Use the block settings to show/hide filter groups and pick an accent color, then save.</List.Item>
                </List>
                <Text as="p" tone="subdued">
                  Shoppers filter instantly — no page reload. The widget reads the
                  collection's public product data (availability, price, vendor,
                  type, tags) and shows/hides the product cards already on the page.
                </Text>
              </BlockStack>
            </Card>
          </BlockStack>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
