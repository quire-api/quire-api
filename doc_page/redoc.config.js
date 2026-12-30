// Redoc's options, used at build time. The values are the computed styles of the Spectacle page.
const TEXT = 'rgb(24, 29, 37)', TEXT_2 = 'rgba(24, 29, 37, 0.8)', GREEN = 'rgb(5, 132, 62)';
const FONT = 'Inter, -apple-system, system-ui, "Segoe UI", Helvetica, Arial, sans-serif';
const MONO = 'Consolas, "Liberation Mono", Courier, monospace';
const response = { color: TEXT, backgroundColor: 'transparent', tabTextColor: 'rgb(245, 245, 245)' };

module.exports = {
  scrollYOffset: 70, // the header and a small gap, like the Spectacle page
  hideDownloadButtons: true,
  hideSecuritySection: true, // the guide has it once, in Authentication, like the Spectacle page
  pathInMiddlePanel: true,
  hideSingleRequestSampleTab: true,
  jsonSamplesExpandLevel: 'all',
  nativeScrollbars: true,
  disableSearch: true, // no index of Redoc; search.js turns the box on with its own search
  labels: { requestSamples: 'Request Example', responseSamples: 'Response Example', enum: 'enum', enumSingleValue: 'value' },
  theme: {
    spacing: { unit: 5, sectionHorizontal: 34.2, sectionVertical: 0 },
    // One switch from three columns to one, where the Spectacle page has it
    breakpoints: { small: '1023px', medium: '1024px', large: '1024px' },
    colors: {
      primary: { main: GREEN },
      text: { primary: TEXT, secondary: TEXT_2 },
      border: { light: 'rgba(0, 0, 0, 0.08)', dark: 'rgba(0, 0, 0, 0.08)' },
      responses: { success: response, error: response, redirect: response, info: response },
    },
    schema: {
      linesColor: 'transparent',
      defaultDetailsWidth: '58.33%',
      typeNameColor: TEXT,
      typeTitleColor: TEXT,
      requireLabelColor: 'rgb(238, 95, 91)',
      labelsTextSize: '14px',
      nestedBackground: 'transparent',
      arrow: { size: '1.1em', color: TEXT_2 },
    },
    typography: {
      fontSize: '14px',
      lineHeight: '21px',
      fontWeightBold: '700',
      fontFamily: FONT,
      optimizeSpeed: false,
      code: {
        fontSize: '12.6px', fontFamily: MONO, lineHeight: '15.75px',
        color: TEXT, backgroundColor: 'rgba(0, 0, 0, 0.04)', wrap: true,
      },
      headings: { fontFamily: FONT, fontWeight: '700', lineHeight: '1.4' },
      links: { color: GREEN, visited: GREEN, hover: GREEN, textDecoration: 'none', hoverTextDecoration: 'underline' },
    },
    sidebar: {
      width: '250px',
      backgroundColor: '#fff',
      textColor: TEXT_2,
      activeTextColor: GREEN,
      groupItems: { activeBackgroundColor: '#fff', activeTextColor: 'rgba(24, 29, 37, 0.6)', textTransform: 'uppercase' },
      level1Items: { activeBackgroundColor: '#fff', activeTextColor: GREEN, textTransform: 'capitalize' },
      arrow: { size: '0', color: 'transparent' },
    },
    rightPanel: { backgroundColor: TEXT, textColor: 'rgb(245, 245, 245)', width: '50%' },
    codeBlock: { backgroundColor: 'rgb(35, 36, 31)' },
    fab: { backgroundColor: 'rgba(24, 29, 37, 0.75)', color: '#fff' },
  },
};
