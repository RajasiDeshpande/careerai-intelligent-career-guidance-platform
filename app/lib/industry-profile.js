export function formatIndustryId(industry, specialization) {
  return `${industry}-${specialization.toLowerCase().replace(/ /g, "-")}`;
}

export function resolveIndustryProfile(industries, industryId) {
  for (const industry of industries) {
    const specialization = industry.subIndustries.find(
      (name) => formatIndustryId(industry.id, name) === industryId
    );
    if (specialization) return { industry, specialization };
  }

  return null;
}
