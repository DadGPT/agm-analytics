# Data Architecture Summary

## Overview
This architecture ensures **accurate nested analytics** where metrics from child levels (Ads) roll up to parent levels (Ad Groups → Campaigns) **without double-counting**.

## Hierarchy Structure

```
Platform (Meta or Google)
  └─ Campaign Type (Boosted Posts, Dark Ads, Search, Display)
      └─ Campaign
          └─ Ad Group / Ad Set
              └─ Ad (SOURCE OF TRUTH for all metrics)
```

## Key Principle: Bottom-Up Aggregation

### ✅ CORRECT Approach
1. **Ad Level** = Direct CSV data (SOURCE OF TRUTH)
2. **Ad Group Level** = SUM of all Ads in that Ad Group
3. **Campaign Level** = SUM of all Ad Groups in that Campaign
4. **Campaign Type Level** = SUM of all Campaigns of that type
5. **Platform Level** = SUM of all Campaign Types

### ❌ WRONG Approach (Double-Counting)
- Campaign metrics + Ad Group metrics + Ad metrics = **INFLATED TOTALS**

## Example

If you have:
- **Campaign A** with 2 ad groups
  - **Ad Group 1** with 2 ads
    - Ad X: $10 spend
    - Ad Y: $15 spend
  - **Ad Group 2** with 1 ad
    - Ad Z: $20 spend

**Correct Calculation:**
- Ad Group 1 metrics: $25 (sum of Ad X + Ad Y)
- Ad Group 2 metrics: $20 (Ad Z)
- Campaign A metrics: $45 (sum of Ad Group 1 + Ad Group 2)

**Wrong Calculation (what we're preventing):**
- Adding campaign CSV row ($45) + ad group rows ($25 + $20) + ad rows ($10 + $15 + $20) = $135 ❌

## Processing Order

1. **Upload Ad CSVs** → Creates ads with actual metrics
2. **Upload Ad Group CSVs** → Updates ad group metadata only (names, status)
3. **Upload Campaign CSVs** → Updates campaign metadata only (names, status, objectives)
4. **Aggregate Metrics** → Calculate all parent metrics from child data

## Campaign Type Classification

### Meta
- **Boosted Posts**: Posts promoted directly from page
- **Dark Ads**: Ads created in Ads Manager (not visible on page)
- Classification based on: `objective`, `is_boosted` field

### Google
- **Search**: Search network campaigns
- **Display**: Display/GDN campaigns
- Classification based on: `campaign_type`, `network_type` field

## CSV Field Mapping

### Meta Fields
- **Campaign**: `campaign_id`, `campaign_name`, `objective`, `status`
- **Ad Set**: `adset_id`, `adset_name`, `campaign_id`, `status`
- **Ad**: `ad_id`, `ad_name`, `adset_id`, `campaign_id`, `status`
- **Metrics**: `impressions`, `reach`, `clicks`, `spend`, `conversions`, `ctr`, `cpc`, `cpm`

### Google Fields
- **Campaign**: `campaign_id`, `campaign`, `campaign_status`, `campaign_type`
- **Ad Group**: `ad_group_id`, `ad_group`, `campaign_id`, `ad_group_status`
- **Ad**: `ad_id`, `ad`, `ad_group_id`, `campaign_id`, `ad_status`
- **Metrics**: `impressions`, `clicks`, `cost`, `conversions`, `conversion_value`, `ctr`, `avg_cpc`, `cost_per_conversion`

## Data Files

1. **`data-architecture.json`** - Complete JSON schema with examples
2. **`src/utils/dataProcessor.js`** - Processing functions that implement this architecture

## Usage

When you upload your CSVs, the system will:
1. Parse each CSV file
2. Store ad-level data as the source of truth
3. Build the nested structure automatically
4. Aggregate metrics bottom-up
5. Display accurate, non-duplicated totals

## Verification

To verify metrics are correct:
- **Platform Total** should equal sum of all Campaign Type totals
- **Campaign Type Total** should equal sum of all Campaign totals
- **Campaign Total** should equal sum of all Ad Group totals
- **Ad Group Total** should equal sum of all Ad totals
- **Ad Total** should match CSV data exactly

## Benefits

✅ No double-counting of spend/impressions/clicks
✅ Clear parent-child relationships
✅ Accurate roll-up metrics at every level
✅ Easy to drill down from platform → campaign → ad group → ad
✅ Consistent metric calculations across all levels
✅ Campaign type segmentation (boosted vs dark, search vs display)
