export interface PhoneCountryOption
{
  iso: string;
  name: string;
  dialCode: string;
}

export const PHONE_COUNTRY_OPTIONS: PhoneCountryOption[] =
[
  { iso: "IN", name: "India", dialCode: "+91" },
  { iso: "US", name: "United States / Canada", dialCode: "+1" },
  { iso: "GB", name: "United Kingdom", dialCode: "+44" },
  { iso: "AE", name: "UAE", dialCode: "+971" },
  { iso: "SG", name: "Singapore", dialCode: "+65" },
  { iso: "AU", name: "Australia", dialCode: "+61" },
  { iso: "DE", name: "Germany", dialCode: "+49" },
  { iso: "NP", name: "Nepal", dialCode: "+977" },
  { iso: "BD", name: "Bangladesh", dialCode: "+880" },
  { iso: "LK", name: "Sri Lanka", dialCode: "+94" },
  { iso: "SA", name: "Saudi Arabia", dialCode: "+966" },
  { iso: "QA", name: "Qatar", dialCode: "+974" },
  { iso: "MY", name: "Malaysia", dialCode: "+60" },
  { iso: "OTHER", name: "Other Country", dialCode: "OTHER" }
];

export function splitStoredPhone(rawPhone?: string | null):
{
  countryCode: string;
  nationalNumber: string;
}
{
  const trimmed = (rawPhone ?? "").trim();
  if (!trimmed)
  {
    return { countryCode: "+91", nationalNumber: "" };
  }

  for (const option of PHONE_COUNTRY_OPTIONS)
  {
    if (option.dialCode !== "OTHER" && trimmed.startsWith(option.dialCode))
    {
      const rest = trimmed.slice(option.dialCode.length).replace(/\D/g, "");
      return { countryCode: option.dialCode, nationalNumber: rest };
    }
  }

  if (trimmed.startsWith("+"))
  {
    const match = trimmed.match(/^(\+\d{1,4})\s*(.*)$/);
    if (match)
    {
      return {
        countryCode: "OTHER",
        nationalNumber: `${match[1].slice(1)}${match[2]}`.replace(/\D/g, "")
      };
    }
  }

  return {
    countryCode: "+91",
    nationalNumber: trimmed.replace(/\D/g, "")
  };
}

export function validatePhoneByCountry(countryCode: string, rawNumber: string):
{
  valid: boolean;
  digits: string;
  formatted: string;
  error: string | null;
}
{
  const digits = rawNumber.replace(/\D/g, "");
  if (countryCode === "+91")
  {
    if (digits.length !== 10)
    {
      return (
      {
        valid: false,
        digits,
        formatted: "",
        error: "Indian mobile number (+91) must be exactly 10 digits."
      });
    }
    return (
    {
      valid: true,
      digits,
      formatted: `+91 ${digits}`,
      error: null
    });
  }

  if (digits.length < 6 || digits.length > 15)
  {
    return (
    {
      valid: false,
      digits,
      formatted: "",
      error: "Enter a valid mobile number (6 to 15 digits) for the selected country."
    });
  }

  return (
  {
    valid: true,
    digits,
    formatted: countryCode === "OTHER" ? `+${digits}` : `${countryCode} ${digits}`,
    error: null
  });
}

export function buildExpectedMujOutlookId(fullName: string, registrationNo: string): string
{
  const firstWord = fullName.trim().toLowerCase().split(/\s+/)[0] ?? "";
  const cleanFirstName = firstWord.replace(/[^a-z0-9]/g, "");
  const cleanRegNo = registrationNo.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!cleanFirstName || !cleanRegNo)
  {
    return "";
  }
  return `${cleanFirstName}.${cleanRegNo}@muj.manipal.edu`;
}

export function validateMujOutlookId(
  fullName: string,
  registrationNo: string,
  outlookId: string
):
{
  valid: boolean;
  normalized: string;
  expected: string;
  error: string | null;
}
{
  const normalized = outlookId.trim().toLowerCase();
  const expected = buildExpectedMujOutlookId(fullName, registrationNo);

  if (!fullName.trim() || !registrationNo.trim())
  {
    return (
    {
      valid: false,
      normalized,
      expected,
      error: "Enter your full name and MUJ registration number first."
    });
  }

  if (!expected)
  {
    return (
    {
      valid: false,
      normalized,
      expected,
      error: "Enter a valid full name and MUJ registration number."
    });
  }

  if (normalized !== expected)
  {
    return (
    {
      valid: false,
      normalized,
      expected,
      error: `MUJ Outlook ID must match firstname.regno@muj.manipal.edu (${expected}).`
    });
  }

  return (
  {
    valid: true,
    normalized,
    expected,
    error: null
  });
}
