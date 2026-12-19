// @ts-check
import {themes as prismThemes} from 'prism-react-renderer';

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: 'Wise Owl Technologies',
  tagline: 'Practical IT fixes, guides and knowledge base articles for Microsoft, VMware and more',
  favicon: 'img/logo.svg',

  url: 'https://wiseowltechnologies.com',
  baseUrl: '/',
  trailingSlash: false,

  onBrokenLinks: 'throw',
  markdown: {
    hooks: {
      onBrokenMarkdownLinks: 'warn',
    },
  },

  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  headTags: [
    {tagName: 'link', attributes: {rel: 'preconnect', href: 'https://fonts.googleapis.com'}},
    {tagName: 'link', attributes: {rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: 'anonymous'}},
  ],
  stylesheets: [
    'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600&family=Space+Grotesk:wght@400;500;700&display=swap',
  ],

  themes: [
    [
      '@easyops-cn/docusaurus-search-local',
      /** @type {import('@easyops-cn/docusaurus-search-local').PluginOptions} */
      ({
        hashed: true,
        language: ['en'],
        docsRouteBasePath: '/kb',
        indexBlog: true,
        indexPages: true,
        highlightSearchTermsOnTargetPage: true,
        explicitSearchResultPath: true,
        searchBarShortcutHint: true,
      }),
    ],
  ],

  plugins: [
    function scriptSourcePlugin() {
      return {
        name: 'script-source',
        configureWebpack() {
          return {module: {rules: [{test: /\.(bat|ps1)$/i, type: 'asset/source'}]}};
        },
      };
    },
  ],

  presets: [
    [
      'classic',
      /** @type {import('@docusaurus/preset-classic').Options} */
      ({
        docs: {
          sidebarPath: './sidebars.js',
          routeBasePath: 'kb',
          showLastUpdateTime: false,
        },
        blog: {
          showReadingTime: true,
          blogTitle: 'Wise Owl Blog',
          blogDescription: 'IT news, lessons learned and walkthroughs',
          feedOptions: {
            type: ['rss', 'atom'],
            xslt: true,
          },
          onInlineTags: 'warn',
          onInlineAuthors: 'warn',
          onUntruncatedBlogPosts: 'warn',
        },
        theme: {
          customCss: './src/css/custom.css',
        },
        sitemap: {
          changefreq: 'weekly',
          priority: 0.5,
        },
      }),
    ],
  ],

  themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
    ({
      image: 'img/social-card.png',
      colorMode: {
        defaultMode: 'dark',
        disableSwitch: false,
        respectPrefersColorScheme: false,
      },
      navbar: {
        title: 'Wise Owl Technologies',
        logo: {
          alt: 'Wise Owl Technologies logo',
          src: 'img/logo.svg',
        },
        items: [
          {type: 'docSidebar', sidebarId: 'kbSidebar', position: 'left', label: 'Knowledge Base'},
                       {
               type: 'dropdown',
               label: 'Tools',
               position: 'left',
               items: [
                 {to: '/tools/m365-lookup', label: 'M365 Domain and Tenant Lookup'},
                  {to: '/tools/email-auth-checker', label: 'SPF, DKIM and DMARC Checker'},
                  {to: '/tools/email-header-analyzer', label: 'Email Header Analyzer'},
               ],
             },
          {to: '/kb/scripts', label: 'Scripts', position: 'left'},
          {to: '/kb/threat-watch', label: 'Threat Watch', position: 'left'},
          {to: '/blog', label: 'Blog', position: 'left'},
          {to: '/kb/about', label: 'About', position: 'left'},
        ],
      },
      footer: {
        style: 'dark',
        links: [
          {
            title: 'Knowledge Base',
            items: [
              {label: 'Microsoft', to: '/kb/category/microsoft'},
              {label: 'VMware', to: '/kb/category/vmware'},
              {label: 'Networking', to: '/kb/category/networking'},
            ],
          },
          {
            title: 'Tools',
            items: [
              {label: 'M365 Domain and Tenant Lookup', to: '/tools/m365-lookup'},
                {label: 'SPF, DKIM and DMARC Checker', to: '/tools/email-auth-checker'},
                {label: 'Email Header Analyzer', to: '/tools/email-header-analyzer'},
            ],
          },
          {
            title: 'More',
            items: [
              {label: 'Threat Watch', to: '/kb/threat-watch'},
              {label: 'Blog', to: '/blog'},
              {label: 'About', to: '/kb/about'},
              {label: 'RSS', href: 'https://wiseowltechnologies.com/blog/rss.xml'},
            ],
          },
        ],
        copyright: `Copyright © ${new Date().getFullYear()} Wise Owl Technologies. Built with Docusaurus.`,
      },
      docs: {
        sidebar: {
          hideable: true,
          autoCollapseCategories: true,
        },
      },
      prism: {
        theme: prismThemes.github,
        darkTheme: prismThemes.vsDark,
        additionalLanguages: ['powershell', 'bash', 'batch', 'ini'],
      },
    }),
};

export default config;
