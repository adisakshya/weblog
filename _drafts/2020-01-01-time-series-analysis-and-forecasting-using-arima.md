---
title: "What’s ahead of time? — Time Series Analysis & Forecasting using ARIMA"
date: 2020-01-01 12:00:00 +0530
author: "Adisakshya Chauhan"
tags: [time-series-analysis, timeseries-forecasting, machine-learning, data-science]
excerpt: "Analysing and forecasting a time series with ARIMA (Auto-Regressive Integrated Moving Average)."
original_url: "https://medium.com/@adisakshya/time-series-b332b7fc6caf"
original_publication: "Medium"
original_publication_date: "2020-01-01"
header:
  teaser: "https://adisakshya.github.io/weblog/assets/images/arima-teaser.webp"
---

![Header image from the original Medium article](https://cdn-images-1.medium.com/max/1000/1*icTOWrmb1m7xxfRvTVXsYg.jpeg)

## Introduction

This article describes the analysis and forecasting of a time series and the implementation of a powerful model known as [ARIMA (Auto-Regressive Integrated Moving Averages)](https://en.wikipedia.org/wiki/Autoregressive_integrated_moving_average) that is a widely used statistical method for time series forecasting that can help understand and predict the behaviour of dynamic systems from experimental or observational data.

In the context of statistics, economics, seismology, meteorology, and geophysics the primary goal of time series analysis is forecasting.

In the context of signal processing, control engineering and communication engineering it is used for signal detection and estimation.

In the context of data mining, pattern recognition and machine learning time series analysis can be used for clustering, classification, query by content, anomaly detection as well as forecasting.

## Okay, so what exactly a time series is?

Time series is a collection of data points organized by relatively deterministic timestamps. Most commonly, a sequence taken at successive equally spaced points in time. (basically, a collection of data points collected at constant time intervals)

### Regression vs Time Series

Regression;

- A mathematical model which aims to estimate the relationship between a dependent variable and one or more independent variables.
- Example- man’s weight may depend on his height and the amount of rice he eats every day.

Time series;

- Describe a dataset whose unit of analysis is a time period rather than a person.
- Time Series is time-dependent.
- Most Time Series have some form of seasonality trends, i.e., variations that are specific to a particular time period or frame. Example, sales of mango are higher in summer seasons.
- Example- stock prices by date.

A possible situation where both these words are used is when we say, **“I want to do a regression on a time series data”**. The meaning of this is to check whether stock prices tomorrow are dependent on today’s stock prices plus some other variables.

## What is time series analysis?

Analysis comprises methods for detailed examination of the data of a time series in order to extract meaningful statistics from the data.

### Stationary time series?

A Time Series is said to be stationary when its statistical properties remain constant over time.

We can assume the series to be stationary if it has constant statistical properties over time, that is the following;

- Constant mean
- Constant variance
- Time independent autocovariance

### Why stationary it is important?

Intuitively, we can say that if a time series has a particular behaviour over time, there is a very high probability that it will follow the same in the future. Most time series models follow this same intuition.

In the case where the stationary conditions are violated, the first important requisite becomes to make the time series stationary.

### How to check the stationarity of a time series?

We can check stationarity using the following methods;

- **Dickey-Fuller Test**: This is one of the statistical tests for checking stationarity. Here the null hypothesis is that the time series is non-stationary. The test results comprise of a Test Statistic and some Critical Values for different confidence levels. If the ‘Test Statistic’ is less than the ‘Critical Value’, we can reject the null hypothesis and say that the series is stationary.
- **Rolling Statistics**: We plot the moving average or moving variance and see if it varies with time.

### How to make a time series stationary?

Time series are non-stationary because of the following 2 reasons;

- **Trend**: Mean vary over time.
- **Seasonality**: Variations are seen at specific time-frames.

So, here the principle is to;

1.  Model or estimate the trend and seasonality in the time series
2.  Remove trend and seasonality from the series to get a stationary series.

### Estimating trend in time series

There exist various ways to estimate the trend in time series some of them are;

- **Aggregation**: The estimate of the trend at time t is obtained by averaging values of the time series within ‘k’ periods of ‘t’. Observations that are nearby in time are also likely to be close in value. Therefore, the average eliminates some of the randomness in the data, leaving a smooth trend component.
- **Smoothing**: The moving average (or rolling averages) of a period (m) is a series of successive averages of m terms at a time. The first average is the mean of the first m terms.

### Eliminating Trend & Seasonality

- **Differencing**: Take the difference of the observation at a particular instant with that at the previous instant.
- **Decomposition**: Both trend and seasonality are modelled separately and the remaining part of the series is returned.

## What is time series forecasting?

It is the use of a model to predict future values based on previously observed values.

### ARIMA Model (Auto-Regressive Integrated Moving Averages)

So here is the response to the statement made above previously **“I want to do a regression on a time series data”.**

### What is ARIMA?

- **Auto-Regression (AR)**: A time series model that uses observations from previous time steps as input to a regression equation to predict the value at the next time step.
- **Moving Average (MA)**: A moving-average model is conceptually a linear regression of the current value of the series against current and previous (observed) white noise error terms or random shocks.

So ARIMA is a model that uses

- The dependent relationship between an observation and some number of lagged observations.
- Differencing of raw observations (e.g. subtracting an observation from an observation at the previous time step) in order to make the time series stationary.
- The dependency between an observation and a residual error from a moving average model applied to lagged observations.

### Forecasting the time series

The ARIMA forecasting for a stationary time series is nothing but a linear (like a linear regression) equation. The predictors depend on the parameters (p,d,q) of the ARIMA model;

1.  Number of AR (Auto-Regressive) terms (p)
2.  Number of MA (Moving Average) terms (q)
3.  Number of nonseasonal differences (d)

### Determining the value of P & Q

Following 2 plots are used to determine these numbers;

1.  **Autocorrelation Function (ACF)**: It is a measure of the correlation between the time series with a lagged version of itself.
2.  **Partial Autocorrelation Function (PACF)**: This measures the correlation between the time series with a lagged version of itself but after eliminating the variations already explained by the intervening comparisons.

In the above two plots,

- **P**: Lag value where the PACF chart crosses upper confidence intervals.
- **Q**: Lag value where ACF chart crosses upper confidence intervals.

## Examples of Time Series Forecasting

- Forecasting the closing price of a stock each day.
- Forecasting product sales in units sold each day for a store.
- Forecasting the birth rate at all hospitals in a city each year.
- Forecasting the number of passengers through an airport/train station each day.
- Forecasting utilization demand on a server each hour.
- Forecasting the size of the rabbit population in a state each breeding season.
- Forecasting the average price of gasoline in a city each day.

## Source code for this article

The source code for this article is written using Python programming language, featuring time series dataset analysis and forecasting by implementing the ARIMA model is present in this [**GitHub repository**](https://github.com/adisakshya/time-series-analysis).

## Summary

Time series is a series of data points indexed (or listed or graphed) organized by relatively deterministic timestamps.

### Analysis

Time series involves working on a dataset whose unit of analysis is a time, to make informed decision making. Providing an opportunity to forecast future values based on previous values. Before start building a time series model, the time series should be made stationary, in the case where the stationary conditions are violated, the first important requisite becomes to make the time series stationary.

### Forecasting

ARIMA, short for “Auto-Regressive Integrated Moving Average”, a class of models that explains a given time series based on its own past values, that is, its own lags and the lagged forecast errors, so that equation can be used to forecast future values.

---

*Originally published on [Medium](https://medium.com/@adisakshya/time-series-b332b7fc6caf).*
