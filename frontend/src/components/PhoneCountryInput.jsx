import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { allCountries } from 'country-telephone-data';

const ALL_WORLD_COUNTRIES = allCountries.map((c) => ({
  iso: c.iso2.toUpperCase(),
  name: c.name,
  code: `+${c.dialCode}`,
  flagUrl: `https://flagcdn.com/w40/${c.iso2.toLowerCase()}.png`,
}));

const DEFAULT_COUNTRY =
  ALL_WORLD_COUNTRIES.find((c) => c.iso === 'EG') || ALL_WORLD_COUNTRIES[0];

const SORTED_BY_CODE_DESC = [...ALL_WORLD_COUNTRIES].sort((a, b) => b.code.length - a.code.length);

function parsePhoneValue(val) {
  const cleaned = (val || '').trim().replace(/[\s\-()]/g, '');
  if (!cleaned) return { country: DEFAULT_COUNTRY, local: '' };
  const withPlus = cleaned.startsWith('00') ? '+' + cleaned.slice(2) : cleaned;
  if (withPlus.startsWith('+')) {
    const matched = SORTED_BY_CODE_DESC.find((c) => withPlus.startsWith(c.code));
    if (matched) {
      return { country: matched, local: withPlus.slice(matched.code.length) };
    }
  }
  return { country: DEFAULT_COUNTRY, local: cleaned };
}

export function normalizePhone(rawInput, countryCode) {
  let digits = (rawInput || '').trim().replace(/[\s\-()]/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) digits = '+' + digits.slice(2);

  if (digits.startsWith('+')) {
    const sorted = [...ALL_WORLD_COUNTRIES].sort((a, b) => b.code.length - a.code.length);
    const matched = sorted.find((c) => digits.startsWith(c.code));
    if (matched) {
      digits = digits.slice(matched.code.length);
    } else {
      return digits;
    }
  } else {
    const bareCode = countryCode.replace('+', '');
    if (digits.startsWith(bareCode) && digits.length > bareCode.length + 6) {
      digits = digits.slice(bareCode.length);
    }
  }

  if (digits.startsWith('0')) digits = digits.slice(1);
  return digits ? `${countryCode}${digits}` : '';
}

export default function PhoneCountryInput({ value, onChange, id }) {
  const [selectedCountry, setSelectedCountry] = useState(() => parsePhoneValue(value).country);
  const [localInput, setLocalInput] = useState(() => parsePhoneValue(value).local);
  const [isOpen, setIsOpen] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    if (normalizePhone(localInput, selectedCountry.code) !== (value || '')) {
      const parsed = parsePhoneValue(value);
      setSelectedCountry(parsed.country);
      setLocalInput(parsed.local);
    }
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (isOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isOpen]);

  const handleTextChange = (val) => {
    let activeCountry = selectedCountry;
    const cleaned = val.trim().replace(/[\s\-()]/g, '');
    const withPlus = cleaned.startsWith('00') ? '+' + cleaned.slice(2) : cleaned;
    if (withPlus.startsWith('+')) {
      const sorted = [...ALL_WORLD_COUNTRIES].sort((a, b) => b.code.length - a.code.length);
      const matched = sorted.find((c) => withPlus.startsWith(c.code));
      if (matched) {
        activeCountry = matched;
        setSelectedCountry(matched);
      }
    }
    setLocalInput(val);
    onChange(normalizePhone(val, activeCountry.code));
  };

  const handleSelectCountry = (country) => {
    setSelectedCountry(country);
    setIsOpen(false);
    setSearch('');
    onChange(normalizePhone(localInput, country.code));
  };

  const filteredCountries = ALL_WORLD_COUNTRIES.filter((c) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase().trim();
    return (
      c.name.toLowerCase().includes(q) ||
      c.code.includes(q) ||
      c.iso.toLowerCase().includes(q)
    );
  });

  return (
    <div ref={containerRef} style={{ position: 'relative' }}>
      {/* Unified Rounded Input Container */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          direction: 'ltr',
          borderRadius: '10px',
          border: `1.5px solid ${isFocused || isOpen ? 'var(--primary)' : 'var(--border-color)'}`,
          boxShadow: isFocused || isOpen ? '0 0 0 3px var(--primary-light)' : 'none',
          backgroundColor: 'var(--bg-surface)',
          transition: 'var(--transition)',
          overflow: 'hidden',
          height: '46px',
        }}
      >
        {/* Country Selector Trigger */}
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '0 12px',
            height: '100%',
            background: 'var(--bg-app)',
            border: 'none',
            borderRight: '1px solid var(--border-color)',
            cursor: 'pointer',
            color: 'var(--text-primary)',
            fontFamily: 'inherit',
            fontSize: '0.88rem',
            fontWeight: 700,
            flexShrink: 0,
          }}
        >
          <img
            src={selectedCountry.flagUrl}
            alt={selectedCountry.iso}
            style={{
              width: '24px',
              height: '16px',
              objectFit: 'cover',
              borderRadius: '3px',
              border: '1px solid rgba(0,0,0,0.1)',
              flexShrink: 0,
            }}
          />
          <span>{selectedCountry.code}</span>
          <ChevronDown
            size={15}
            style={{
              color: 'var(--text-muted)',
              transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform 0.15s ease',
            }}
          />
        </button>

        {/* Phone Number Text Input */}
        <input
          id={id}
          type="tel"
          required
          dir="ltr"
          placeholder="Type number or +code"
          value={localInput}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          onChange={(e) => handleTextChange(e.target.value)}
          style={{
            flex: 1,
            border: 'none',
            outline: 'none',
            padding: '0 14px',
            height: '100%',
            backgroundColor: 'transparent',
            color: 'var(--text-primary)',
            fontFamily: 'inherit',
            fontSize: '0.92rem',
            minWidth: 0,
          }}
        />
      </div>

      {/* Live Normalized Preview */}
      {value && (
        <div style={{ marginTop: '5px', fontSize: '0.76rem', color: 'var(--primary)', fontWeight: 700, direction: 'ltr', textAlign: 'right' }}>
          {value}
        </div>
      )}

      {/* Searchable Dropdown */}
      {isOpen && (
        <div
          style={{
            position: 'absolute',
            top: '52px',
            left: 0,
            width: '320px',
            maxWidth: '90vw',
            backgroundColor: 'var(--bg-surface)',
            borderRadius: '12px',
            border: '1.5px solid var(--primary)',
            boxShadow: '0 16px 36px rgba(15, 23, 42, 0.16)',
            zIndex: 1200,
            overflow: 'hidden',
            direction: 'ltr',
          }}
        >
          {/* Search Input */}
          <div style={{ padding: '10px', borderBottom: '1px solid var(--border-color)', backgroundColor: 'var(--bg-app)' }}>
            <div style={{ position: 'relative' }}>
              <Search
                size={15}
                style={{
                  position: 'absolute',
                  left: '10px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--primary)',
                }}
              />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search by country or code..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 10px 8px 32px',
                  borderRadius: '8px',
                  border: '1px solid var(--primary)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  fontFamily: 'inherit',
                  fontSize: '0.82rem',
                  outline: 'none',
                }}
              />
            </div>
          </div>

          {/* Country List */}
          <div style={{ maxHeight: '250px', overflowY: 'auto' }}>
            {filteredCountries.length === 0 ? (
              <div style={{ padding: '14px', textAlign: 'center', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                No matching country
              </div>
            ) : (
              filteredCountries.map((c) => {
                const isSelected = c.iso === selectedCountry.iso;
                return (
                  <button
                    key={c.iso}
                    type="button"
                    onClick={() => handleSelectCountry(c)}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      border: 'none',
                      borderBottom: '1px solid var(--border-light)',
                      backgroundColor: isSelected ? 'var(--primary-light)' : 'transparent',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                      textAlign: 'left',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                        {c.name}
                      </div>
                      <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--primary)' }}>
                        {c.code}
                      </div>
                    </div>
                    <img
                      src={c.flagUrl}
                      alt={c.iso}
                      loading="lazy"
                      style={{
                        width: '28px',
                        height: '19px',
                        objectFit: 'cover',
                        borderRadius: '3px',
                        border: '1px solid rgba(0,0,0,0.12)',
                        flexShrink: 0,
                      }}
                    />
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
