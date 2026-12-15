import React from "react";
import { Helmet } from "react-helmet-async";
import { SITE_URL } from "../data/content";

export const Seo: React.FC<{ title: string; description: string; path: string }> = ({ title, description, path }) => (
  <Helmet>
    <title>{title}</title>
    <meta name="description" content={description} />
    <link rel="canonical" href={`${SITE_URL}${path}`} />
    <meta property="og:title" content={title} />
    <meta property="og:description" content={description} />
    <meta property="og:url" content={`${SITE_URL}${path}`} />
  </Helmet>
);
