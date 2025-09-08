// -------- SWR 

import axios from "axios";
import useSWR from "swr";
import useSWRMutation from "swr/mutation";


// const baseURL = window.location.origin;
// export const serverDomain = "https://gdn-dev.extensionerp.com";
// export const BASE_URL = baseURL.includes("localhost")
//   ? "https://gdn-dev.extensionerp.com"
//   : "";
// export const ResourceEndPoint = "api/resource";
// export const APP_URL = `${BASE_URL}/app`;
// export const AUTH_TOKEN = `token `;


// const defaultHeaders = {
//   "Content-Type": "application/json",
// };

// if (baseURL.includes("localhost")) {
//   defaultHeaders["Authorization"] = AUTH_TOKEN;
// }

// export const makeRequest = async ({
//   method = "GET",
//   headers,
//   additionalUrl = "",
//   body,
//   res,
// }) => {
//   try {
//     const response = await axios.request({
//       method,
//       url: `${BASE_URL}/${ResourceEndPoint}${additionalUrl}`,
//       headers: {...defaultHeaders, ...headers},
//       data: body,
//     });

//     return response.data;
//   } catch (error) {
//     const status = error?.response?.status;
//     const errorData = error?.response?.data;
//     const details =
//       errorData?.data?.[0]?.details ||
//       errorData?.message ||
//       "No additional details.";
//     if (errorData?.code === "INVALID_TOKEN") {
//       console.warn("⚠️ Invalid Token");
//     }

//     throw error;
//   }
// };

// export const MainmakeRequest = async ({
//   method = "GET",
//   headers,
//   additionalUrl = "",
//   body,
//   res,
// }) => {
//   try {
//     const response = await axios.request({
//       method,
//       url: `${BASE_URL}${additionalUrl}`,
//       headers: {...defaultHeaders, ...headers},
//       data: body,
//     });

//     return response.data;
//   } catch (error) {
//     const status = error?.response?.status;
//     const errorData = error?.response?.data;
//     const details =
//       errorData?.data?.[0]?.details ||
//       errorData?.message ||
//       "No additional details.";

//     if (errorData?.code === "INVALID_TOKEN") {
//       console.warn("⚠️ Invalid Token");
//     }

//     throw error;
//   }
// };





// -------- helper ---------

export const getUrlString = ({ fields, filters, order_by, url }) => {
  let queryParams = [];

  // fields
  if (fields && fields.length > 0) {
    queryParams.push(
      `fields=${encodeURIComponent(JSON.stringify(fields))}`
    );
  }

  // filters
  if (filters && filters.length > 0) {
    queryParams.push(
      `filters=${encodeURIComponent(JSON.stringify(filters))}`
    );
  }

  // order by
  if (order_by) {
    queryParams.push(`order_by=${encodeURIComponent(order_by)}`);
  }

  // limit (optional, default 20, override if needed)
  queryParams.push("limit=0");

  const queryString = queryParams.join("&");
  return `${url}?${queryString}`;
};


const baseURL = window.location.origin;
export const serverDomain = "https://gdn-dev.extensionerp.com";
export const BASE_URL = baseURL.includes("localhost")
  ? "https://gdn-dev.extensionerp.com"
  : "";
export const ResourceEndPoint = "api/resource";
export const APP_URL = `${BASE_URL}/app`;
export const AUTH_TOKEN = `token 7515500897b0f29:35c1d4b97fc1f27`;

const defaultHeaders = {
  "Content-Type": "application/json",
};

if (baseURL.includes("localhost")) {
  defaultHeaders["Authorization"] = AUTH_TOKEN;
}


const axiosInstance = axios.create({
  baseURL: BASE_URL || undefined, 
  headers: { ...defaultHeaders },
   withCredentials: true,
});

export const axiosFetcher = async (key, fetchConfig = {}) => {
  const url = typeof key === "string" ? key : key;
  const cfg = Array.isArray(key) ? key[1] || {} : fetchConfig || {};
  const { method = "GET", headers = {}, body } = cfg || {};

  try {
    const res = await axiosInstance.request({
      method,
      url,
      headers: { ...axiosInstance.defaults.headers, ...headers },
      data: body,
    });
    return res.data;
  } catch (error) {
    const status = error?.response?.status;
    const errorData = error?.response?.data;
    const details =
      errorData?.data?.[0]?.details ||
      errorData?.message ||
      "No additional details.";

    if (errorData?.code === "INVALID_TOKEN") {
      console.warn("Invalid Token");
    }

    // attach useful fields to thrown error
    const e = new Error(details);
    e.status = status;
    e.data = errorData;
    throw e;
  }
};

export const MainmakeRequest = async ({
  method = "GET",
  headers,
  additionalUrl = "",
  body,
  res,
}) => {
  try {
    const response = await axios.request({
      method,
      url: `${BASE_URL}${additionalUrl}`,
      headers: {...defaultHeaders, ...headers},
      data: body,
       withCredentials: true,
    });

    return response.data;
  } catch (error) {
    const status = error?.response?.status;
    const errorData = error?.response?.data;
    const details =
      errorData?.data?.[0]?.details ||
      errorData?.message ||
      "No additional details.";

    if (errorData?.code === "INVALID_TOKEN") {
      console.warn("⚠️ Invalid Token");
    }

    throw error;
  }
};


const buildResourceUrl = (additionalUrl = "") =>
  `${BASE_URL ? BASE_URL : ""}/${ResourceEndPoint}${additionalUrl}`.replace(
    /([^:]\/)\/+/g,
    "$1"
  ); 



export const useResource = (additionalUrl = "", options = {}) => {
  const url = buildResourceUrl(additionalUrl);
  const key = options.fetchConfig ? [url, options.fetchConfig] : url;
  const swrOptions = options.swr || { revalidateOnFocus: false };
  return useSWR(key, axiosFetcher, swrOptions);
};



export const useResourceMutation = (additionalUrl = "") => {
  const url = buildResourceUrl(additionalUrl);

  const mutationFn = async (urlKey, {arg}) => {
    const { method = "POST", headers = {}, body } = arg || {};

    try {
      const res = await axiosInstance.request({
        method,
        url,
        headers: { ...axiosInstance.defaults.headers, ...headers },
        data: body,
      });
      return res.data;
    } catch (error) {
      const errorData = error?.response?.data;
      if (errorData?.code === "INVALID_TOKEN") {
        console.warn("Invalid Token");
      }
      const details =
        errorData?.data?.[0]?.details ||
        errorData?.message ||
        "No additional details.";
      const e = new Error(details);
      e.data = errorData;
      throw e;
    }
  };

  return useSWRMutation(url, mutationFn);
};


export { axiosInstance };
